// Supabase simulado para las pruebas en el navegador: guarda las cuentas y
// las tablas en memoria y aplica, de forma simplificada, las mismas reglas de
// acceso que supabase/esquema.sql. Las reglas reales se prueban contra
// PostgreSQL en pruebas/esquema.mjs; aquí se prueba cómo reacciona la app.
import crypto from 'node:crypto';

const TABLAS = ['zonas', 'arboles', 'mediciones'];
const ROLES = ['admin', 'editor', 'lector', 'pendiente'];
const LEEN = new Set(['admin', 'editor', 'lector']);
const ESCRIBEN = new Set(['admin', 'editor']);
const error = (message, code) => ({ error: { message, code: code || '' } });

export function crearSupabaseSimulado() {
  const cuentas = new Map();   // email -> { id, email, clave }
  const perfiles = new Map();  // id -> { id, email, nombre, rol, creado }
  const sesiones = new Map();  // token -> id
  const datos = Object.fromEntries(TABLAS.map((t) => [t, new Map()]));
  let reloj = 0;
  const ahora = () => new Date((reloj = Math.max(Date.now(), reloj + 1))).toISOString();

  function abrirSesion(c) {
    const token = crypto.randomUUID();
    sesiones.set(token, c.id);
    return { session: { access_token: token, user: { id: c.id, email: c.email } } };
  }
  const filtrar = (filas, q) => filas.filter((f) => q.filtros.every(({ op, col, val }) =>
    (op === 'eq' ? f[col] === val : op === 'gt' ? String(f[col]) > String(val) : false)));
  function ordenar(filas, orden) {
    return filas.sort((a, b) => {
      for (const { col, asc } of orden) {
        if (a[col] < b[col]) return asc ? -1 : 1;
        if (a[col] > b[col]) return asc ? 1 : -1;
      }
      return 0;
    });
  }
  function seleccionar(filas, q) {
    let r = ordenar(filtrar(filas, q), q.orden);
    if (q.cabecera) return { data: null, count: r.length };
    const count = q.contar ? r.length : null;
    if (q.rango) r = r.slice(q.rango[0], q.rango[1] + 1);
    const cols = q.columnas === '*' ? null : q.columnas.split(',').map((c) => c.trim());
    r = r.map((f) => (cols ? Object.fromEntries(cols.map((c) => [c, f[c] ?? null])) : { ...f }));
    if (q.unaOMenos) return r.length > 1 ? error('Se esperaba una sola fila', 'PGRST116') : { data: r[0] || null };
    return { data: r, count };
  }

  function consultaPerfiles(uid, rol, q) {
    // Cada cuenta ve su propio perfil; los administradores ven todos
    const visibles = [...perfiles.values()].filter((p) => rol === 'admin' || p.id === uid);
    if (q.accion === 'select') return seleccionar(visibles, q);
    if (q.accion !== 'update') return error('permission denied for table perfiles', '42501');
    if (rol !== 'admin') return { data: null }; // la regla no deja cambiar nada, y PostgreSQL no lo trata como error
    if ('rol' in q.valores && !ROLES.includes(q.valores.rol)) return error('violates check constraint "perfiles_rol_check"', '23514');
    const cambian = new Set(filtrar(visibles, q));
    const admins = [...perfiles.values()].filter((p) => (cambian.has(p) && 'rol' in q.valores ? q.valores.rol : p.rol) === 'admin');
    if (!admins.length) return error('Debe quedar al menos un administrador', 'P0001');
    for (const p of cambian) for (const k of ['rol', 'nombre']) if (k in q.valores) p[k] = q.valores[k];
    return { data: null };
  }
  function consultaDatos(rol, q) {
    const tabla = datos[q.tabla];
    if (q.accion === 'select') return seleccionar(LEEN.has(rol) ? [...tabla.values()] : [], q);
    if (q.accion !== 'upsert') return error('permission denied for table ' + q.tabla, '42501');
    if (!ESCRIBEN.has(rol)) return error(`new row violates row-level security policy for table "${q.tabla}"`, '42501');
    for (const f of q.filas) tabla.set(f.id, { ...f, actualizado: ahora() });
    return { data: null };
  }

  const operaciones = {
    registrar({ email, password, nombre }) {
      email = String(email).toLowerCase();
      if (cuentas.has(email)) return error('User already registered');
      if (String(password).length < 6) return error('Password should be at least 6 characters');
      const c = { id: crypto.randomUUID(), email, clave: password };
      cuentas.set(email, c);
      // Igual que nuevo_usuario(): la primera cuenta es administradora y las demás esperan aprobación
      const hayAdmin = [...perfiles.values()].some((p) => p.rol === 'admin');
      perfiles.set(c.id, { id: c.id, email, nombre: nombre || email, rol: hayAdmin ? 'pendiente' : 'admin', creado: ahora() });
      return abrirSesion(c);
    },
    entrar({ email, password }) {
      const c = cuentas.get(String(email).toLowerCase());
      return c && c.clave === password ? abrirSesion(c) : error('Invalid login credentials');
    },
    clave({ token, password }) {
      const id = sesiones.get(token);
      const c = [...cuentas.values()].find((x) => x.id === id);
      if (!c) return error('Auth session missing!');
      if (c.clave === password) return error('New password should be different from the old password.');
      c.clave = password;
      return {};
    },
    consulta({ token, q }) {
      const uid = sesiones.get(token) || null;
      const rol = uid && perfiles.has(uid) ? perfiles.get(uid).rol : null;
      if (q.tabla === 'perfiles') return consultaPerfiles(uid, rol, q);
      if (!TABLAS.includes(q.tabla)) return error(`relation "${q.tabla}" does not exist`, '42P01');
      return consultaDatos(rol, q);
    },
  };

  return {
    atender(m) { return (operaciones[m && m.op] || (() => error('Operación desconocida')))(m); },
    // Ayudas para que la prueba revise el estado del servidor
    contar: () => TABLAS.map((t) => datos[t].size),
    cuenta: (email) => {
      const c = cuentas.get(email); if (!c) return null;
      const p = perfiles.get(c.id);
      return { id: c.id, clave: c.clave, rol: p && p.rol };
    },
  };
}
