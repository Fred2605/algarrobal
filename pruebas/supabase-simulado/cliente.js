/* Supabase simulado para las pruebas en el navegador. Reemplaza a
   vendor/supabase.js con la parte de supabase-js que usa la app.
   Cada llamada va a window.__supabaseSimulado, una función que la prueba
   expone desde Node (servidor.mjs), donde viven las cuentas y las tablas. */
(function () {
  'use strict';
  const SIN_RED = { error: { message: 'TypeError: Failed to fetch' } };
  function llamar(op, datos) {
    if (!navigator.onLine) return Promise.resolve(SIN_RED);
    return window.__supabaseSimulado({ op, ...datos }).catch(() => SIN_RED);
  }

  function createClient(url, clave, opciones) {
    const storageKey = (opciones && opciones.auth && opciones.auth.storageKey) || 'sb-simulado';
    let sesion = null;
    try { sesion = JSON.parse(localStorage.getItem(storageKey)); } catch (e) { /* sin sesión */ }
    const escuchas = new Set();
    function fijar(s, evento) {
      sesion = s;
      if (s) localStorage.setItem(storageKey, JSON.stringify(s)); else localStorage.removeItem(storageKey);
      for (const fn of escuchas) setTimeout(() => fn(evento, s), 0);
    }
    function conSesion(r) {
      if (r.error) return { data: { user: null, session: null }, error: r.error };
      fijar(r.session, 'SIGNED_IN');
      return { data: { user: r.session.user, session: r.session }, error: null };
    }

    const auth = {
      async getSession() { return { data: { session: sesion }, error: null }; },
      onAuthStateChange(fn) { escuchas.add(fn); return { data: { subscription: { unsubscribe() { escuchas.delete(fn); } } } }; },
      async signInWithPassword({ email, password }) { return conSesion(await llamar('entrar', { email, password })); },
      async signUp({ email, password, options }) {
        return conSesion(await llamar('registrar', { email, password, nombre: options && options.data && options.data.nombre }));
      },
      async signOut() { fijar(null, 'SIGNED_OUT'); return { error: null }; },
      async resetPasswordForEmail() { return { data: {}, error: null }; },
      async updateUser({ password }) {
        const r = await llamar('clave', { token: sesion && sesion.access_token, password });
        if (r.error) return { data: { user: null }, error: r.error };
        fijar(sesion, 'USER_UPDATED');
        return { data: { user: sesion.user }, error: null };
      },
    };

    // Constructor de consultas: guarda los pasos y se ejecuta al hacer await
    function consulta(tabla, inicial) {
      const q = { tabla, accion: 'select', columnas: '*', filtros: [], orden: [], ...inicial };
      const b = {
        select(columnas, o) { q.columnas = columnas || '*'; if (o && o.count) q.contar = true; if (o && o.head) q.cabecera = true; return b; },
        eq(col, val) { q.filtros.push({ op: 'eq', col, val }); return b; },
        gt(col, val) { q.filtros.push({ op: 'gt', col, val }); return b; },
        order(col, o) { q.orden.push({ col, asc: !o || o.ascending !== false }); return b; },
        range(desde, hasta) { q.rango = [desde, hasta]; return b; },
        maybeSingle() { q.unaOMenos = true; return b; },
        then(ok, mal) {
          return llamar('consulta', { token: sesion && sesion.access_token, q })
            .then(r => ({ data: null, count: null, error: null, ...r })).then(ok, mal);
        },
      };
      return b;
    }
    return {
      auth,
      from(tabla) {
        return {
          select: (columnas, o) => consulta(tabla).select(columnas, o),
          upsert: (filas, o) => consulta(tabla, { accion: 'upsert', filas, conflicto: o && o.onConflict }),
          update: (valores) => consulta(tabla, { accion: 'update', valores }),
        };
      },
    };
  }

  window.supabase = { createClient };
})();
