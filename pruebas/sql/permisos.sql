-- =====================================================================
--  Pruebas de supabase/esquema.sql: roles, reglas de seguridad por fila,
--  restricciones y vistas. Las ejecuta pruebas/esquema.mjs, un bloque a
--  la vez: cada bloque empieza con «-- prueba:» y falla si lanza un error.
--
--  Personas de la prueba
--    Ana   a0000000-…-001  primera cuenta: administradora
--    Beto  b0000000-…-002  cuenta pendiente que Ana aprueba como lector
--    Carla c0000000-…-003  cuenta pendiente que Ana aprueba como editora
-- =====================================================================

-- prueba: la primera cuenta queda como administradora y las siguientes esperan aprobación
insert into auth.users (id, email, raw_user_meta_data) values ('a0000000-0000-4000-8000-000000000001', 'ana@ejemplo.org', '{"nombre":"Ana"}');
insert into auth.users (id, email) values ('b0000000-0000-4000-8000-000000000002', 'beto@ejemplo.org');
insert into auth.users (id, email) values ('c0000000-0000-4000-8000-000000000003', 'carla@ejemplo.org');
do $$ begin
  assert (select rol from public.perfiles where id = 'a0000000-0000-4000-8000-000000000001') = 'admin', 'la primera cuenta no quedó como admin';
  assert (select rol from public.perfiles where id = 'b0000000-0000-4000-8000-000000000002') = 'pendiente', 'la segunda cuenta no quedó pendiente';
  assert (select rol from public.perfiles where id = 'c0000000-0000-4000-8000-000000000003') = 'pendiente', 'la tercera cuenta no quedó pendiente';
  assert (select nombre from public.perfiles where id = 'a0000000-0000-4000-8000-000000000001') = 'Ana', 'no usó el nombre del registro';
  assert (select nombre from public.perfiles where id = 'b0000000-0000-4000-8000-000000000002') = 'beto', 'sin nombre debía usar la parte del correo antes de la @';
end $$;

-- prueba: sin sesión no se ve ninguna tabla ni vista
insert into public.zonas (id, nombre) values ('10000000-0000-4000-8000-000000000009', 'Semilla');
set role anon;
do $$
declare t text;
begin
  foreach t in array array['zonas','arboles','mediciones','perfiles','v_crecimiento_arboles','v_resumen_zonas'] loop
    begin
      execute format('select count(*) from public.%I', t);
      raise exception 'FALLA: sin sesión se pudo leer %', t;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;
reset role;

-- prueba: una cuenta pendiente no ve datos ni otras cuentas, solo su propio perfil
set role authenticated;
select set_config('request.jwt.claim.sub', 'b0000000-0000-4000-8000-000000000002', false);
do $$ begin
  assert (select count(*) from public.zonas) = 0, 'una cuenta pendiente ve zonas';
  assert (select count(*) from public.v_resumen_zonas) = 0, 'una cuenta pendiente ve el resumen por zona';
  assert (select count(*) from public.perfiles) = 1, 'una cuenta pendiente ve perfiles ajenos';
  assert (select rol from public.perfiles) = 'pendiente', 'una cuenta pendiente no ve su propio rol';
  begin
    insert into public.zonas (nombre) values ('Intrusa');
    raise exception 'FALLA: una cuenta pendiente creó una zona';
  exception when insufficient_privilege then null;
  end;
  update public.perfiles set rol = 'lector' where id = 'b0000000-0000-4000-8000-000000000002';
  assert (select rol from public.perfiles) = 'pendiente', 'una cuenta pendiente se aprobó a sí misma';
end $$;
reset role;

-- prueba: la administradora ve todas las cuentas y aprueba a Beto como lector
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', false);
do $$ begin
  assert (select count(*) from public.perfiles) = 3, 'la admin no ve todas las cuentas';
  assert (select count(*) from public.perfiles where rol = 'pendiente') = 2, 'la admin no ve las cuentas por aprobar';
end $$;
update public.perfiles set rol = 'lector' where id = 'b0000000-0000-4000-8000-000000000002';
do $$ begin
  assert (select rol from public.perfiles where id = 'b0000000-0000-4000-8000-000000000002') = 'lector', 'la admin no pudo aprobar la cuenta';
end $$;
reset role;

-- prueba: un lector ve los datos pero no puede crear, cambiar ni borrar
set role authenticated;
select set_config('request.jwt.claim.sub', 'b0000000-0000-4000-8000-000000000002', false);
do $$ begin
  assert (select count(*) from public.zonas) = 1, 'el lector no ve la zona';
  begin
    insert into public.zonas (nombre) values ('Intrusa');
    raise exception 'FALLA: el lector creó una zona';
  exception when insufficient_privilege then null;
  end;
  update public.zonas set nombre = 'Cambiada';
  delete from public.zonas;
  assert (select nombre from public.zonas) = 'Semilla', 'el lector cambió o borró la zona';
end $$;
reset role;

-- prueba: un lector no puede subirse el rol ni ver los correos de las demás cuentas
set role authenticated;
select set_config('request.jwt.claim.sub', 'b0000000-0000-4000-8000-000000000002', false);
update public.perfiles set rol = 'admin' where id = 'b0000000-0000-4000-8000-000000000002';
do $$ begin
  assert (select rol from public.perfiles where id = 'b0000000-0000-4000-8000-000000000002') = 'lector', 'el lector se dio el rol de admin';
  assert (select count(*) from public.perfiles) = 1, 'el lector ve los perfiles de las demás cuentas';
end $$;
reset role;

-- prueba: la administradora asigna el rol de editora
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', false);
update public.perfiles set rol = 'editor' where id = 'c0000000-0000-4000-8000-000000000003';
do $$ begin
  assert (select rol from public.perfiles where id = 'c0000000-0000-4000-8000-000000000003') = 'editor', 'la admin no pudo asignar el rol';
end $$;
reset role;

-- prueba: una editora registra zona, árbol y mediciones, y queda como autora
set role authenticated;
select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000003', false);
insert into public.zonas (id, nombre, lat, lon, area_ha) values ('10000000-0000-4000-8000-000000000001', 'Quebrada', -5.19, -80.63, 2);
insert into public.arboles (id, zona_id, codigo, lat, lon) values ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Q-001', -5.191, -80.631);
insert into public.mediciones (arbol_id, fecha, dap_cm, altura_m, sanidad) values
  ('20000000-0000-4000-8000-000000000001', '2024-03-20', 10, 4.0, 0),
  ('20000000-0000-4000-8000-000000000001', '2025-03-20', 11, 4.3, 1);
do $$ begin
  assert (select creado_por from public.zonas where id = '10000000-0000-4000-8000-000000000001') = 'c0000000-0000-4000-8000-000000000003', 'la zona no guardó a su autora';
  assert (select count(*) from public.mediciones where actualizado_por = 'c0000000-0000-4000-8000-000000000003') = 2, 'las mediciones no guardaron a su autora';
  assert (select extensions.st_astext(geom) from public.arboles where id = '20000000-0000-4000-8000-000000000001') = 'POINT(-80.631 -5.191)', 'la geometría del árbol no sale de lat y lon';
end $$;
reset role;

-- prueba: nadie puede cambiar el autor ni la fecha de creación de un registro
set role authenticated;
select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000003', false);
update public.zonas set creado_por = 'a0000000-0000-4000-8000-000000000001', creado = '2000-01-01', notas = 'Revisada'
  where id = '10000000-0000-4000-8000-000000000001';
do $$ begin
  assert (select creado_por from public.zonas where id = '10000000-0000-4000-8000-000000000001') = 'c0000000-0000-4000-8000-000000000003', 'se pudo cambiar el autor';
  assert (select creado from public.zonas where id = '10000000-0000-4000-8000-000000000001') > '2020-01-01', 'se pudo cambiar la fecha de creación';
  assert (select notas from public.zonas where id = '10000000-0000-4000-8000-000000000001') = 'Revisada', 'no se guardó el cambio permitido';
end $$;
reset role;

-- prueba: solo la administradora borra registros
insert into public.zonas (id, nombre) values ('10000000-0000-4000-8000-000000000002', 'Zona vacía');
set role authenticated;
select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000003', false);
delete from public.zonas where id = '10000000-0000-4000-8000-000000000002';
do $$ begin
  assert exists (select 1 from public.zonas where id = '10000000-0000-4000-8000-000000000002'), 'una editora borró una zona';
end $$;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', false);
delete from public.zonas where id = '10000000-0000-4000-8000-000000000002';
do $$ begin
  assert not exists (select 1 from public.zonas where id = '10000000-0000-4000-8000-000000000002'), 'la admin no pudo borrar la zona';
end $$;
reset role;

-- prueba: la base rechaza valores imposibles aunque la app falle
set role authenticated;
select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000003', false);
do $$
declare
  malas text[] := array[
    $q$insert into public.mediciones (arbol_id, fecha, dap_cm) values ('20000000-0000-4000-8000-000000000001', '2026-01-01', 600)$q$,
    $q$insert into public.mediciones (arbol_id, fecha, dap_cm) values ('20000000-0000-4000-8000-000000000001', '2026-01-01', -5)$q$,
    $q$insert into public.mediciones (arbol_id, fecha, altura_m) values ('20000000-0000-4000-8000-000000000001', '2026-01-01', 75)$q$,
    $q$insert into public.mediciones (arbol_id, fecha, psi_mpa) values ('20000000-0000-4000-8000-000000000001', '2026-01-01', 1.5)$q$,
    $q$insert into public.mediciones (arbol_id, fecha, sanidad) values ('20000000-0000-4000-8000-000000000001', '2026-01-01', 4)$q$,
    $q$insert into public.zonas (nombre, lat) values ('Fuera del mapa', 95)$q$,
    $q$insert into public.zonas (nombre, area_ha) values ('Sin área', 0)$q$,
    $q$insert into public.zonas (nombre) values ('   ')$q$,
    $q$insert into public.zonas (nombre, suelo) values ('Suelo raro', 'lunar')$q$
  ];
  q text;
begin
  foreach q in array malas loop
    begin
      execute q;
      raise exception 'FALLA: se aceptó %', q;
    exception when check_violation then null;
    end;
  end loop;
  begin
    insert into public.mediciones (arbol_id, fecha, dap_cm) values ('99999999-0000-4000-8000-000000000000', '2026-01-01', 10);
    raise exception 'FALLA: se aceptó una medición de un árbol que no existe';
  exception when foreign_key_violation then null;
  end;
end $$;
reset role;

-- prueba: un código de árbol no se repite en la zona, sin importar mayúsculas
set role authenticated;
select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000003', false);
do $$ begin
  insert into public.arboles (zona_id, codigo) values ('10000000-0000-4000-8000-000000000001', 'q-001');
  raise exception 'FALLA: se repitió el código q-001';
exception when unique_violation then null;
end $$;
reset role;

-- prueba: las vistas calculan el crecimiento por árbol y el resumen por zona
set role authenticated;
select set_config('request.jwt.claim.sub', 'b0000000-0000-4000-8000-000000000002', false);
do $$
declare c record; z record;
begin
  select * into c from public.v_crecimiento_arboles where arbol_id = '20000000-0000-4000-8000-000000000001';
  assert c.mediciones_dap = 2, 'el árbol debía tener 2 mediciones de DAP';
  assert c.crec_dap_cm_anio between 0.99 and 1.01, format('crecimiento en DAP %s, se esperaba 1 cm/año', c.crec_dap_cm_anio);
  -- área basal: pi/4 * (11² - 10²) = 16.49 cm² en un año
  assert c.crec_area_basal_cm2_anio between 16.4 and 16.6, format('crecimiento en área basal %s, se esperaba 16.5 cm²/año', c.crec_area_basal_cm2_anio);
  select * into z from public.v_resumen_zonas where zona_id = '10000000-0000-4000-8000-000000000001';
  assert z.arboles = 1, 'el resumen debía contar 1 árbol';
  assert z.dap_medio_cm = 11, format('DAP medio %s, se esperaba el último valor (11)', z.dap_medio_cm);
  assert z.densidad_arb_ha = 0.5, format('densidad %s, se esperaba 1 árbol en 2 ha', z.densidad_arb_ha);
  assert z.sanos_pct = 0, 'la última sanidad era «daño leve», así que 0 % sanos';
end $$;
reset role;

-- prueba: la administradora puede quitar el acceso devolviendo la cuenta a pendiente
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', false);
update public.perfiles set rol = 'pendiente' where id = 'b0000000-0000-4000-8000-000000000002';
select set_config('request.jwt.claim.sub', 'b0000000-0000-4000-8000-000000000002', false);
do $$ begin
  assert (select count(*) from public.zonas) = 0, 'sin acceso, Beto sigue viendo zonas';
  assert (select count(*) from public.v_crecimiento_arboles) = 0, 'sin acceso, Beto sigue viendo el crecimiento';
end $$;
reset role;

-- prueba: un borrado lógico saca el árbol de las vistas y libera su código
set role authenticated;
select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000003', false);
update public.arboles set eliminado = true where id = '20000000-0000-4000-8000-000000000001';
insert into public.arboles (zona_id, codigo) values ('10000000-0000-4000-8000-000000000001', 'Q-001');
do $$ begin
  assert not exists (select 1 from public.v_crecimiento_arboles where arbol_id = '20000000-0000-4000-8000-000000000001'), 'el árbol borrado sigue en la vista';
  assert (select arboles from public.v_resumen_zonas where zona_id = '10000000-0000-4000-8000-000000000001') = 1, 'el resumen debía contar solo el árbol nuevo';
end $$;
reset role;

-- prueba: no se puede quedar la base sin administrador
set role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', false);
do $$ begin
  update public.perfiles set rol = 'lector' where id = 'a0000000-0000-4000-8000-000000000001';
  raise exception 'FALLA: la única admin dejó de serlo';
exception when raise_exception then
  if sqlerrm not like '%al menos un administrador%' then raise; end if;
end $$;
update public.perfiles set rol = 'admin' where id = 'c0000000-0000-4000-8000-000000000003';
update public.perfiles set rol = 'lector' where id = 'a0000000-0000-4000-8000-000000000001';
reset role;
-- ya como lectora, Ana solo ve su propio perfil: el conteo se hace sin restricciones
do $$ begin
  assert (select rol from public.perfiles where id = 'a0000000-0000-4000-8000-000000000001') = 'lector', 'con otra admin, Ana sí podía dejar el rol';
  assert (select count(*) from public.perfiles where rol = 'admin') = 1, 'debía quedar exactamente una admin';
end $$;
