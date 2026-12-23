/* =====================================================================
   Algarrobal · Almacén de datos
   - Guarda todo en el dispositivo (IndexedDB), así funciona sin conexión.
   - Cada cambio queda en una cola de "pendientes" y se sube a Supabase
     cuando hay internet. Luego se descargan los cambios de los demás.
   - Si no hay configuración de Supabase, trabaja en modo local.
   ===================================================================== */
(function () {
  'use strict';

  const TABLAS = ['zonas', 'arboles', 'mediciones'];
  const COLUMNAS = {
    zonas: ['id', 'nombre', 'region', 'tipo', 'lat', 'lon', 'altitud_m', 'area_ha', 'precipitacion_mm', 'napa_m', 'suelo',
      'salinidad', 'pastoreo', 'plagas', 'gen_he', 'gen_ho', 'gen_alelos', 'gen_marcador', 'notas', 'ejemplo', 'eliminado'],
    arboles: ['id', 'zona_id', 'codigo', 'especie', 'forma', 'espinas', 'foliolo_mm', 'pinnas', 'edad_estimada', 'lat', 'lon',
      'muestra_adn', 'grupo_genetico', 'haplotipo', 'notas', 'ejemplo', 'eliminado'],
    mediciones: ['id', 'arbol_id', 'fecha', 'dap_cm', 'altura_m', 'copa_m', 'sanidad', 'afe_cm2_g', 'spad', 'psi_mpa',
      'vainas_kg', 'notas', 'ejemplo', 'eliminado'],
  };
  const NUMERICAS = new Set(['lat', 'lon', 'altitud_m', 'area_ha', 'precipitacion_mm', 'napa_m', 'salinidad', 'pastoreo', 'plagas',
    'gen_he', 'gen_ho', 'gen_alelos', 'foliolo_mm', 'pinnas', 'edad_estimada', 'dap_cm', 'altura_m', 'copa_m', 'sanidad',
    'afe_cm2_g', 'spad', 'psi_mpa', 'vainas_kg']);
  const ENTERAS = new Set(['salinidad', 'pastoreo', 'plagas', 'sanidad']);
  const MARGEN_MS = 5 * 60 * 1000; // se vuelve a pedir un margen de 5 min para no perder cambios

  const A = {
    modo: 'local',            // 'local' | 'nube'
    sb: null,
    usuario: null,            // {id, email}
    perfil: null,             // {rol, nombre}; rol: 'admin' | 'editor' | 'lector' | 'pendiente'
    porAprobar: 0,            // cuentas que esperan aprobación (solo lo cuenta un administrador)
    datos: { zonas: new Map(), arboles: new Map(), mediciones: new Map() },
    pendientes: new Map(),    // 'tabla:id' -> {k, tabla, id, t, error}
    meta: new Map(),
    estado: 'inicio',         // 'ok' | 'sincronizando' | 'offline' | 'error' | 'sin-sesion'
    recuperando: false,       // true cuando se abre el enlace de «olvidé mi contraseña»
    avisoEnlace: null,
    errorSync: null,
    ultimaSync: null,
    escuchas: new Set(),
  };

  /* ---------------- Utilidades ---------------- */
  function uuid() {
    try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* contexto no seguro */ }
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  function limpiar(tabla, f) {
    const o = {};
    for (const c of COLUMNAS[tabla]) {
      let v = f[c];
      if (v === undefined || v === '') v = null;
      if (v != null && NUMERICAS.has(c)) {
        v = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
        if (!Number.isFinite(v)) v = null;
        else if (ENTERAS.has(c)) v = Math.round(v);
      }
      if (typeof v === 'string') v = v.trim();
      o[c] = v;
    }
    o.ejemplo = !!f.ejemplo;
    o.eliminado = !!f.eliminado;
    if (f.actualizado) o.actualizado = f.actualizado;
    return o;
  }
  function paraEnviar(tabla, f) {
    const o = {};
    for (const c of COLUMNAS[tabla]) o[c] = f[c] === undefined ? null : f[c];
    return o;
  }
  function avisar() { for (const fn of A.escuchas) { try { fn(); } catch (e) { console.error(e); } } }

  /* ---------------- IndexedDB ---------------- */
  let idb = null;
  function abrirIDB() {
    return new Promise((res, rej) => {
      const rq = indexedDB.open('algarrobal', 1);
      rq.onupgradeneeded = () => {
        const d = rq.result;
        for (const t of TABLAS) if (!d.objectStoreNames.contains(t)) d.createObjectStore(t, { keyPath: 'id' });
        if (!d.objectStoreNames.contains('pendientes')) d.createObjectStore('pendientes', { keyPath: 'k' });
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'k' });
      };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    });
  }
  function transaccion(stores, fn) {
    return new Promise((res, rej) => {
      const t = idb.transaction(stores, 'readwrite');
      try { fn(t); } catch (e) { try { t.abort(); } catch (x) { /* nada */ } rej(e); return; }
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('Transacción cancelada'));
    });
  }
  function leerTodo(store) {
    return new Promise((res, rej) => {
      const rq = idb.transaction(store).objectStore(store).getAll();
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    });
  }
  async function fijarMeta(k, v) {
    A.meta.set(k, v);
    await transaccion(['meta'], t => t.objectStore('meta').put({ k, v }));
  }
  const leerMeta = k => A.meta.get(k);

  async function cargarLocal() {
    for (const t of TABLAS) A.datos[t] = new Map((await leerTodo(t)).map(r => [r.id, r]));
    A.pendientes = new Map((await leerTodo('pendientes')).map(p => [p.k, p]));
    A.meta = new Map((await leerTodo('meta')).map(m => [m.k, m.v]));
    A.ultimaSync = leerMeta('ultimaSync') || null;
  }
  async function borrarTodoLocal() {
    await transaccion([...TABLAS, 'pendientes', 'meta'], t => {
      for (const s of [...TABLAS, 'pendientes', 'meta']) t.objectStore(s).clear();
    });
    for (const s of TABLAS) A.datos[s] = new Map();
    A.pendientes = new Map(); A.meta = new Map(); A.ultimaSync = null;
  }

  /* ---------------- Lectura ---------------- */
  function todos(tabla) { return [...A.datos[tabla].values()].filter(r => !r.eliminado); }
  function obtener(tabla, id) { const r = A.datos[tabla].get(id); return r && !r.eliminado ? r : null; }

  /* ---------------- Escritura ----------------
     ops: [{tabla, fila}] para crear/actualizar, [{tabla, id, borrar:true}] para eliminar */
  async function guardarVarios(ops) {
    const ahora = Date.now();
    const cambios = [];
    for (const op of ops) {
      const mapa = A.datos[op.tabla];
      if (op.borrar) {
        const vieja = mapa.get(op.id);
        if (!vieja) continue;
        if (A.modo === 'local') { cambios.push({ tabla: op.tabla, borrarId: op.id }); continue; }
        const fila = { ...vieja, eliminado: true, _local: ahora };
        cambios.push({ tabla: op.tabla, fila });
      } else {
        const fila = limpiar(op.tabla, op.fila);
        if (!fila.id) fila.id = uuid();
        const vieja = mapa.get(fila.id);
        if (vieja && vieja.actualizado && !fila.actualizado) fila.actualizado = vieja.actualizado;
        fila._local = ahora;
        cambios.push({ tabla: op.tabla, fila });
      }
    }
    if (!cambios.length) return [];
    await transaccion([...TABLAS, 'pendientes'], t => {
      for (const c of cambios) {
        if (c.borrarId) { t.objectStore(c.tabla).delete(c.borrarId); continue; }
        t.objectStore(c.tabla).put(c.fila);
        if (A.modo === 'nube') {
          const k = c.tabla + ':' + c.fila.id;
          t.objectStore('pendientes').put({ k, tabla: c.tabla, id: c.fila.id, t: ahora });
        }
      }
    });
    for (const c of cambios) {
      if (c.borrarId) { A.datos[c.tabla].delete(c.borrarId); continue; }
      A.datos[c.tabla].set(c.fila.id, c.fila);
      if (A.modo === 'nube') {
        const k = c.tabla + ':' + c.fila.id;
        A.pendientes.set(k, { k, tabla: c.tabla, id: c.fila.id, t: ahora });
      }
    }
    avisar();
    programarSync();
    return cambios.filter(c => c.fila).map(c => c.fila.id);
  }
  const guardar = (tabla, fila) => guardarVarios([{ tabla, fila }]).then(ids => ids[0]);
  const eliminar = (tabla, id) => guardarVarios([{ tabla, id, borrar: true }]);

  /* ---------------- Sincronización ---------------- */
  function esErrorRed(e) {
    if (!e) return false;
    if (!e.code) return true;                          // fallo de fetch: sin código de PostgreSQL
    if (String(e.code).startsWith('PGRST3')) return true; // token vencido: reintentar luego
    return /fetch|network|timeout|conexi/i.test(e.message || '');
  }
  function traducirError(e) {
    const c = e && e.code;
    if (c === '23505') return 'Ya existe un árbol con ese código en la zona (quizás lo registró otra persona). Cambia el código del árbol.';
    if (c === '23503') return 'Depende de una zona o un árbol que todavía no se pudo subir. Resuelve primero ese registro; esta medición se subirá después.';
    if (c === '23514') return 'Hay un valor fuera del rango permitido. Revisa los números del registro.';
    if (c === '42501') return 'Tu usuario no tiene permiso para guardar cambios. Pide el rol de editor.';
    if (c === '22P02' || c === '22007' || c === '22008') return 'Hay un dato con formato inválido (número o fecha).';
    return (e && e.message) || 'Error desconocido';
  }
  async function quitarPendientes(tabla, lote) {
    const quitar = lote.filter(p => { const act = A.pendientes.get(p.k); return act && act.t === p.t; });
    if (!quitar.length) return;
    const borrados = quitar.map(p => A.datos[tabla].get(p.id)).filter(f => f && f.eliminado).map(f => f.id);
    await transaccion([tabla, 'pendientes'], t => {
      for (const p of quitar) t.objectStore('pendientes').delete(p.k);
      for (const id of borrados) t.objectStore(tabla).delete(id);
    });
    for (const p of quitar) A.pendientes.delete(p.k);
    for (const id of borrados) A.datos[tabla].delete(id);
  }
  async function marcarError(p, msg) {
    const act = A.pendientes.get(p.k); if (!act) return;
    act.error = msg;
    await transaccion(['pendientes'], t => t.objectStore('pendientes').put(act));
  }
  async function subir() {
    const lista = [...A.pendientes.values()].map(p => ({ ...p }));
    for (const tabla of TABLAS) {
      const items = lista.filter(p => p.tabla === tabla);
      for (let i = 0; i < items.length; i += 200) {
        const lote = items.slice(i, i + 200);
        const conFila = lote.filter(p => A.datos[tabla].has(p.id));
        const sinFila = lote.filter(p => !A.datos[tabla].has(p.id));
        if (sinFila.length) await quitarPendientes(tabla, sinFila);
        if (!conFila.length) continue;
        const filas = conFila.map(p => paraEnviar(tabla, A.datos[tabla].get(p.id)));
        const { error } = await A.sb.from(tabla).upsert(filas, { onConflict: 'id' });
        if (!error) { await quitarPendientes(tabla, conFila); continue; }
        if (esErrorRed(error)) throw error;
        // Algún registro falló: se prueban uno por uno para aislarlo
        for (const p of conFila) {
          const f = A.datos[tabla].get(p.id);
          if (!f) { await quitarPendientes(tabla, [p]); continue; }
          const r = await A.sb.from(tabla).upsert([paraEnviar(tabla, f)], { onConflict: 'id' });
          if (!r.error) await quitarPendientes(tabla, [p]);
          else if (esErrorRed(r.error)) throw r.error;
          else await marcarError(p, traducirError(r.error));
        }
      }
    }
  }
  async function bajar() {
    for (const tabla of TABLAS) {
      const clave = 'wm:' + tabla;
      const wm = leerMeta(clave) || null;
      const desde = wm ? new Date(Date.parse(wm) - MARGEN_MS).toISOString() : null;
      let maxWm = wm, inicio = 0;
      const recibidas = [];
      for (;;) {
        let q = A.sb.from(tabla).select(COLUMNAS[tabla].join(',') + ',actualizado')
          .order('actualizado', { ascending: true }).order('id', { ascending: true })
          .range(inicio, inicio + 999);
        if (desde) q = q.gt('actualizado', desde);
        const { data, error } = await q;
        if (error) throw error;
        recibidas.push(...data);
        for (const r of data) if (!maxWm || Date.parse(r.actualizado) > Date.parse(maxWm)) maxWm = r.actualizado;
        if (data.length < 1000) break;
        inicio += 1000;
      }
      const aplicar = recibidas.filter(r => !A.pendientes.has(tabla + ':' + r.id));
      if (aplicar.length) {
        await transaccion([tabla], t => {
          const st = t.objectStore(tabla);
          for (const r of aplicar) { if (r.eliminado) st.delete(r.id); else st.put(r); }
        });
        for (const r of aplicar) { if (r.eliminado) A.datos[tabla].delete(r.id); else A.datos[tabla].set(r.id, r); }
      }
      if (maxWm && maxWm !== wm) await fijarMeta(clave, maxWm);
    }
  }
  async function actualizarPerfil() {
    if (!A.usuario) return;
    const { data, error } = await A.sb.from('perfiles').select('rol,nombre,email').eq('id', A.usuario.id).maybeSingle();
    // Sin perfil guardado no se sabe qué puede ver la cuenta, así que el error detiene la sincronización
    if (error) { if (esErrorRed(error) || !A.perfil) throw error; return; }
    A.perfil = data ? { rol: data.rol, nombre: data.nombre } : { rol: 'pendiente', nombre: A.usuario.email };
    await fijarMeta('perfil', A.perfil);
  }
  async function contarPorAprobar() {
    if (!A.perfil || A.perfil.rol !== 'admin') { A.porAprobar = 0; return; }
    const { count, error } = await A.sb.from('perfiles').select('id', { count: 'exact', head: true }).eq('rol', 'pendiente');
    if (error) { if (esErrorRed(error)) throw error; return; }
    A.porAprobar = count || 0;
  }
  // Una cuenta sin aprobar no conserva datos del equipo en el dispositivo.
  // Sus propios cambios sin subir se guardan, para enviarlos si la vuelven a aprobar.
  async function vaciarDescargados() {
    const quitar = TABLAS.map(tabla => [tabla, [...A.datos[tabla].keys()].filter(id => !A.pendientes.has(tabla + ':' + id))]);
    const marcas = TABLAS.map(tabla => 'wm:' + tabla).filter(k => A.meta.has(k));
    if (!marcas.length && !quitar.some(([, ids]) => ids.length)) return;
    await transaccion([...TABLAS, 'meta'], t => {
      for (const [tabla, ids] of quitar) for (const id of ids) t.objectStore(tabla).delete(id);
      for (const k of marcas) t.objectStore('meta').delete(k);
    });
    for (const [tabla, ids] of quitar) for (const id of ids) A.datos[tabla].delete(id);
    for (const k of marcas) A.meta.delete(k);
  }

  let enCurso = null, temporizador = 0;
  function programarSync(ms = 1500) {
    if (A.modo !== 'nube') return;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => { sincronizar(); }, ms);
  }
  function sincronizar() {
    if (A.modo !== 'nube' || !A.usuario) return Promise.resolve();
    if (enCurso) return enCurso;
    if (!navigator.onLine) { A.estado = 'offline'; avisar(); return Promise.resolve(); }
    enCurso = (async () => {
      A.estado = 'sincronizando'; avisar();
      try {
        const { data, error } = await A.sb.auth.getSession();
        if (error && esErrorRed(error)) throw error;
        if (!data || !data.session) { A.estado = 'sin-sesion'; return; }
        await actualizarPerfil();
        if (A.perfil.rol === 'pendiente') {
          await vaciarDescargados();
          A.porAprobar = 0; A.errorSync = null; A.estado = 'ok';
          return;
        }
        await contarPorAprobar();
        await subir();
        await bajar();
        A.ultimaSync = new Date().toISOString();
        await fijarMeta('ultimaSync', A.ultimaSync);
        A.errorSync = null;
        A.estado = contarErrores() ? 'error' : 'ok';
      } catch (e) {
        A.errorSync = (e && e.message) || String(e);
        A.estado = esErrorRed(e) ? 'offline' : 'error';
      } finally {
        enCurso = null;
        avisar();
      }
    })();
    return enCurso;
  }
  function contarErrores() { let n = 0; for (const p of A.pendientes.values()) if (p.error) n++; return n; }
  async function reintentar() {
    await transaccion(['pendientes'], t => {
      for (const p of A.pendientes.values()) { if (p.error) { delete p.error; t.objectStore('pendientes').put(p); } }
    });
    return sincronizar();
  }
  // Descarta un cambio local que no se puede subir y recupera la versión del servidor
  async function descartarPendiente(k) {
    const p = A.pendientes.get(k); if (!p) return;
    // Si se descarta un árbol repetido, sus mediciones pendientes pasan al árbol que ya está en la nube
    let reubicar = null;
    if (p.tabla === 'arboles') {
      const a = A.datos.arboles.get(p.id);
      const hijas = [...A.pendientes.values()]
        .filter(q => q.tabla === 'mediciones' && (A.datos.mediciones.get(q.id) || {}).arbol_id === p.id).map(q => q.id);
      if (a && hijas.length) reubicar = { zona: a.zona_id, codigo: String(a.codigo || '').trim().toLowerCase(), hijas };
    }
    await transaccion([p.tabla, 'pendientes', 'meta'], t => {
      t.objectStore('pendientes').delete(k);
      t.objectStore(p.tabla).delete(p.id);
      t.objectStore('meta').delete('wm:' + p.tabla);
    });
    A.pendientes.delete(k); A.datos[p.tabla].delete(p.id); A.meta.delete('wm:' + p.tabla);
    avisar();
    await sincronizar();
    if (reubicar) {
      const destino = [...A.datos.arboles.values()].find(a => !a.eliminado && a.zona_id === reubicar.zona
        && String(a.codigo || '').trim().toLowerCase() === reubicar.codigo);
      if (destino) {
        const ops = reubicar.hijas.map(id => A.datos.mediciones.get(id)).filter(Boolean)
          .map(m => ({ tabla: 'mediciones', fila: { ...m, arbol_id: destino.id } }));
        if (ops.length) { await guardarVarios(ops); await sincronizar(); }
      }
    }
  }

  /* ---------------- Sesión ---------------- */
  async function fijarUsuario(u) {
    const previo = leerMeta('usuario');
    if (previo && previo.id !== u.id) await borrarTodoLocal(); // otra cuenta en este dispositivo
    A.usuario = { id: u.id, email: u.email };
    A.perfil = leerMeta('perfil') || null;
    await fijarMeta('usuario', A.usuario);
  }
  async function entrar(email, clave) {
    const { data, error } = await A.sb.auth.signInWithPassword({ email, password: clave });
    if (error) throw new Error(traducirAuth(error));
    await fijarUsuario(data.user);
    avisar();
    await sincronizar();
  }
  async function registrarse(nombre, email, clave) {
    const destino = location.href.split('#')[0].split('?')[0];
    const { data, error } = await A.sb.auth.signUp({ email, password: clave, options: { data: { nombre }, emailRedirectTo: destino } });
    if (error) throw new Error(traducirAuth(error));
    if (data.session && data.user) { await fijarUsuario(data.user); avisar(); await sincronizar(); return { confirmar: false }; }
    return { confirmar: true };
  }
  async function salir() {
    try { await A.sb.auth.signOut({ scope: 'local' }); } catch (e) { /* sin conexión: igual se cierra localmente */ }
    await borrarTodoLocal();
    A.usuario = null; A.perfil = null; A.porAprobar = 0; A.estado = 'inicio';
    avisar();
  }
  function traducirAuth(e) {
    const m = (e && e.message) || '';
    if (/invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
    if (/email not confirmed/i.test(m)) return 'Tu correo aún no está confirmado. Revisa tu bandeja de entrada.';
    if (/already registered|already exists/i.test(m)) return 'Ese correo ya tiene una cuenta. Inicia sesión.';
    if (/password/i.test(m) && /least|short|characters/i.test(m)) return 'La contraseña es muy corta (mínimo 6 caracteres).';
    if (/fetch|network/i.test(m)) return 'No hay conexión con el servidor. Revisa tu internet.';
    if (/rate limit|too many/i.test(m)) return 'Demasiados intentos seguidos. Espera unos minutos.';
    if (/new password should be different/i.test(m)) return 'La contraseña nueva debe ser distinta de la anterior.';
    if (/session|jwt|token/i.test(m)) return 'El enlace ya venció. Pide uno nuevo desde «Olvidé mi contraseña».';
    return m || 'No se pudo completar la operación.';
  }
  async function enviarRecuperacion(email) {
    const destino = location.href.split('#')[0].split('?')[0];
    const { error } = await A.sb.auth.resetPasswordForEmail(email, { redirectTo: destino });
    if (error) throw new Error(traducirAuth(error));
  }
  async function cambiarClave(nueva) {
    const { data, error } = await A.sb.auth.updateUser({ password: nueva });
    if (error) throw new Error(traducirAuth(error));
    A.recuperando = false;
    if (data && data.user) await fijarUsuario(data.user);
    avisar();
    await sincronizar();
  }
  function salirRecuperacion() { A.recuperando = false; A.avisoEnlace = null; avisar(); }
  async function usuarios() {
    const { data, error } = await A.sb.from('perfiles').select('id,email,nombre,rol,creado').order('creado');
    if (error) throw new Error(traducirError(error));
    return data;
  }
  async function cambiarRol(id, rol) {
    const { error } = await A.sb.from('perfiles').update({ rol }).eq('id', id);
    if (error) throw new Error(/administrador/i.test(error.message) ? 'Debe quedar al menos un administrador.' : traducirError(error));
    if (A.usuario && id === A.usuario.id) { await actualizarPerfil(); sincronizar(); }
    try { await contarPorAprobar(); } catch (e) { /* se vuelve a contar en la próxima sincronización */ }
    avisar();
  }

  /* ---------------- Inicio ---------------- */
  async function iniciar(cfg) {
    idb = await abrirIDB();
    await cargarLocal();
    const conNube = cfg && cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase && window.supabase.createClient;
    if (!conNube) { A.modo = 'local'; A.estado = 'ok'; return; }
    A.modo = 'nube';
    // Se lee el enlace del correo antes de crear el cliente, porque supabase-js limpia la dirección
    const enlace = new URLSearchParams(String(location.hash || '').replace(/^#/, ''));
    // Recuperación de contraseña e invitación del administrador llevan a la misma pantalla: crear la contraseña
    if (['recovery', 'invite'].includes(enlace.get('type'))) A.recuperando = true;
    if (enlace.get('error')) {
      const d = (enlace.get('error_description') || '') + (enlace.get('error_code') || '');
      A.avisoEnlace = /expired|invalid|otp/i.test(d)
        ? 'El enlace ya venció o se usó antes. Pide uno nuevo desde «Olvidé mi contraseña».'
        : 'No se pudo abrir el enlace del correo. Pide uno nuevo.';
    }
    A.sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'algarrobal-sesion' },
    });
    const guardado = leerMeta('usuario') || null;
    let sesion = null, errorSesion = null;
    try { const r = await A.sb.auth.getSession(); sesion = r.data && r.data.session; errorSesion = r.error; }
    catch (e) { errorSesion = e; }
    if (sesion && sesion.user) await fijarUsuario(sesion.user);
    else if (guardado && (errorSesion || !navigator.onLine)) {
      // Sin conexión: se sigue trabajando con la última cuenta usada
      A.usuario = guardado; A.perfil = leerMeta('perfil') || null; A.estado = 'offline';
    } else if (guardado) {
      // La sesión venció: se conserva la identidad para no perder datos, pero se pide entrar
      A.usuario = guardado; A.perfil = leerMeta('perfil') || null; A.estado = 'sin-sesion';
    }
    A.sb.auth.onAuthStateChange((evento, s) => {
      if (evento === 'PASSWORD_RECOVERY') { A.recuperando = true; avisar(); return; }
      if (evento === 'SIGNED_IN' && s && s.user && (!A.usuario || A.usuario.id !== s.user.id)) {
        fijarUsuario(s.user).then(() => { avisar(); sincronizar(); });
      }
    });
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    window.addEventListener('online', () => sincronizar());
    window.addEventListener('offline', () => { A.estado = 'offline'; avisar(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sincronizar(); });
    setInterval(() => { if (document.visibilityState === 'visible') sincronizar(); }, 120000);
    if (A.usuario && A.estado !== 'sin-sesion' && !A.recuperando) sincronizar();
  }

  window.Almacen = {
    COLUMNAS, uuid, iniciar, todos, obtener, guardar, guardarVarios, eliminar,
    sincronizar, reintentar, descartarPendiente, entrar, registrarse, salir, usuarios, cambiarRol,
    enviarRecuperacion, cambiarClave, salirRecuperacion,
    alCambiar(fn) { A.escuchas.add(fn); return () => A.escuchas.delete(fn); },
    get modo() { return A.modo; },
    get recuperando() { return A.recuperando; },
    get avisoEnlace() { return A.avisoEnlace; },
    get usuario() { return A.usuario; },
    // Sin perfil todavía no se sabe el rol: se trata como pendiente hasta que llegue del servidor
    get rol() { return A.modo === 'local' ? 'admin' : (A.perfil && A.perfil.rol) || 'pendiente'; },
    get perfilCargado() { return A.modo === 'local' || !!A.perfil; },
    get porAprobar() { return A.porAprobar; },
    get nombre() { return (A.perfil && A.perfil.nombre) || (A.usuario && A.usuario.email) || ''; },
    puedeEditar() { return A.modo === 'local' || ['admin', 'editor'].includes(this.rol); },
    esAdmin() { return A.modo === 'nube' && this.rol === 'admin'; },
    estaPendiente(tabla, id) { return A.pendientes.has(tabla + ':' + id); },
    estado() {
      return {
        modo: A.modo, estado: A.estado, online: navigator.onLine,
        pendientes: A.pendientes.size, errores: [...A.pendientes.values()].filter(p => p.error),
        ultimaSync: A.ultimaSync, errorSync: A.errorSync,
      };
    },
  };
})();
