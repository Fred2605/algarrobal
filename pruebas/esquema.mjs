// Prueba supabase/esquema.sql en un Postgres real con PostGIS (PGlite, en
// memoria): que se aplica, que se puede volver a aplicar sin perder datos y
// que los roles, las reglas de seguridad y las vistas hacen lo que dicen.
// Uso: node pruebas/esquema.mjs
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { postgis } from '@electric-sql/pglite-postgis';
import fs from 'node:fs';

const leer = (ruta) => fs.readFileSync(new URL(ruta, import.meta.url), 'utf8');
const esquema = leer('../supabase/esquema.sql');
const db = new PGlite({ extensions: { postgis, pgcrypto } });

let fallas = 0;
const resultados = [];
async function prueba(nombre, fn) {
  try {
    await fn();
    resultados.push(`ok     ${nombre}`);
  } catch (e) {
    fallas++;
    resultados.push(`FALLA  ${nombre}\n       ${String(e.message).split('\n')[0]}`);
  } finally {
    // cada prueba empieza como superusuario y sin sesión, aunque la anterior haya fallado a medias
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`).catch(() => {});
  }
}
const contar = async () => (await db.query(
  `select (select count(*) from public.zonas)::int z, (select count(*) from public.arboles)::int a,
          (select count(*) from public.mediciones)::int m, (select count(*) from public.perfiles)::int p`)).rows[0];

await db.exec(leer('sql/supabase-minimo.sql'));
await prueba('el esquema se aplica en un Postgres con PostGIS', () => db.exec(esquema));
await prueba('el esquema se puede volver a aplicar', () => db.exec(esquema));

// Bloques de pruebas/sql/permisos.sql, separados por «-- prueba: nombre»
const bloques = leer('sql/permisos.sql').split(/^-- prueba: /m).slice(1);
for (const b of bloques) {
  const salto = b.indexOf('\n');
  await prueba(b.slice(0, salto).trim(), () => db.exec(b.slice(salto + 1)));
}

await prueba('volver a aplicar el esquema con datos no borra nada', async () => {
  const antes = await contar();
  await db.exec(esquema);
  const despues = await contar();
  if (JSON.stringify(antes) !== JSON.stringify(despues)) throw new Error(`antes ${JSON.stringify(antes)}, después ${JSON.stringify(despues)}`);
  if (antes.z === 0 || antes.m === 0) throw new Error('la prueba debía tener datos');
});

// Una base creada con la primera versión del esquema (sin el rol «pendiente») se actualiza
// ejecutando el esquema nuevo: las cuentas que ya existían conservan su rol y sus datos.
await prueba('una base de la primera versión se actualiza sin perder cuentas ni datos', async () => {
  const vieja = new PGlite({ extensions: { postgis, pgcrypto } });
  try {
    await vieja.exec(leer('sql/supabase-minimo.sql'));
    await vieja.exec(leer('sql/esquema-version-1.sql'));
    await vieja.exec(`
      insert into auth.users (id, email) values ('a0000000-0000-4000-8000-000000000001', 'ana@ejemplo.org');
      insert into auth.users (id, email) values ('b0000000-0000-4000-8000-000000000002', 'beto@ejemplo.org');
      insert into public.zonas (nombre) values ('Quebrada');`);
    await vieja.exec(esquema);
    await vieja.exec(`
      insert into auth.users (id, email) values ('c0000000-0000-4000-8000-000000000003', 'carla@ejemplo.org');
      set role authenticated;
      select set_config('request.jwt.claim.sub', 'b0000000-0000-4000-8000-000000000002', false);`);
    const beto = (await vieja.query(`select count(*)::int n from public.zonas`)).rows[0].n;
    await vieja.exec(`reset role;`);
    const roles = (await vieja.query(`select email, rol from public.perfiles order by email`)).rows.map((r) => `${r.email.split('@')[0]}:${r.rol}`).join(' ');
    if (roles !== 'ana:admin beto:lector carla:pendiente') throw new Error(`roles después de actualizar: ${roles}`);
    if (beto !== 1) throw new Error(`el lector que ya existía ve ${beto} zonas en vez de 1`);
  } finally {
    await vieja.close();
  }
});

console.log(resultados.join('\n'));
console.log(`\n${resultados.length - fallas} de ${resultados.length} pruebas del esquema pasaron`);
await db.close();
process.exit(fallas ? 1 : 0);
