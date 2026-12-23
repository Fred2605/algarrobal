-- =====================================================================
--  ALGARROBAL · Base de datos para Supabase (PostgreSQL + PostGIS)
--
--  Cómo usarlo: en Supabase abre "SQL Editor", crea una consulta nueva,
--  pega TODO este archivo y pulsa "Run". Se puede ejecutar más de una
--  vez sin perder datos.
--
--  Contenido
--    1. Extensiones
--    2. Usuarios y roles (admin, editor, lector, pendiente)
--    3. Tablas: zonas, arboles, mediciones
--    4. Reglas de seguridad (Row Level Security)
--    5. Vistas de análisis (crecimiento por árbol y resumen por zona)
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. EXTENSIONES
-- ---------------------------------------------------------------------
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto with schema extensions;


-- ---------------------------------------------------------------------
-- 2. USUARIOS Y ROLES
--    admin  : todo, incluido asignar roles
--    editor : registra y modifica zonas, árboles y mediciones
--    lector : solo consulta
--    pendiente : cuenta nueva sin acceso a los datos hasta que un
--                administrador le asigne otro rol
--    La primera persona que se registra queda como admin; las demás
--    quedan pendientes de aprobación.
-- ---------------------------------------------------------------------
create table if not exists public.perfiles (
  id      uuid primary key references auth.users(id) on delete cascade,
  email   text,
  nombre  text,
  rol     text not null default 'pendiente' check (rol in ('admin','editor','lector','pendiente')),
  creado  timestamptz not null default now()
);

-- Bases creadas con la primera versión: se agrega el rol «pendiente».
-- Las cuentas que ya existían conservan su rol.
alter table public.perfiles drop constraint if exists perfiles_rol_check;
alter table public.perfiles add constraint perfiles_rol_check
  check (rol in ('admin','editor','lector','pendiente'));
alter table public.perfiles alter column rol set default 'pendiente';

create or replace function public.rol_actual() returns text
language sql stable security definer set search_path = public as $$
  select rol from public.perfiles where id = auth.uid()
$$;

create or replace function public.puede_leer() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select rol in ('admin','editor','lector') from public.perfiles where id = auth.uid()), false)
$$;

create or replace function public.puede_editar() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select rol in ('admin','editor') from public.perfiles where id = auth.uid()), false)
$$;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select rol = 'admin' from public.perfiles where id = auth.uid()), false)
$$;

-- Crea el perfil al registrarse un usuario: la primera cuenta es admin,
-- las siguientes esperan aprobación
create or replace function public.nuevo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, email, nombre, rol)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data->>'nombre',''), split_part(new.email,'@',1)),
    case when exists (select 1 from public.perfiles where rol = 'admin') then 'pendiente' else 'admin' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.nuevo_usuario();

-- Impide quedarse sin ningún administrador
create or replace function public.proteger_ultimo_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.rol = 'admin' and (tg_op = 'DELETE' or new.rol <> 'admin') then
    if (select count(*) from public.perfiles where rol = 'admin' and id <> old.id) = 0 then
      raise exception 'Debe quedar al menos un administrador';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

drop trigger if exists proteger_admin on public.perfiles;
create trigger proteger_admin
  before update or delete on public.perfiles
  for each row execute function public.proteger_ultimo_admin();


-- ---------------------------------------------------------------------
-- 3. TABLAS
--    Los identificadores (uuid) los genera la app, así un registro
--    creado sin conexión conserva su identidad al sincronizarse.
--    "eliminado" es un borrado lógico para que la eliminación también
--    llegue a los celulares que trabajan sin conexión.
-- ---------------------------------------------------------------------

-- Marca de tiempo y autor de cada cambio
create or replace function public.marcar_cambio() returns trigger
language plpgsql as $$
begin
  new.actualizado := now();
  new.actualizado_por := auth.uid();
  if tg_op = 'INSERT' then
    new.creado := coalesce(new.creado, now());
    new.creado_por := coalesce(new.creado_por, auth.uid());
  else
    new.creado := old.creado;
    new.creado_por := old.creado_por;
  end if;
  return new;
end $$;

-- ZONAS: áreas de bosque que se comparan
create table if not exists public.zonas (
  id                uuid primary key default extensions.gen_random_uuid(),
  nombre            text not null check (length(trim(nombre)) > 0),
  region            text,
  tipo              text,
  lat               double precision check (lat between -90 and 90),
  lon               double precision check (lon between -180 and 180),
  altitud_m         numeric,
  area_ha           numeric check (area_ha > 0),
  precipitacion_mm  numeric check (precipitacion_mm >= 0),
  napa_m            numeric check (napa_m >= 0),
  suelo             text check (suelo in ('pedregoso','arenoso','franco-arenoso','franco','arcilloso')),
  salinidad         smallint check (salinidad between 0 and 2),
  pastoreo          smallint check (pastoreo between 0 and 3),
  plagas            smallint check (plagas between 0 and 3),
  gen_he            numeric check (gen_he between 0 and 1),
  gen_ho            numeric check (gen_ho between 0 and 1),
  gen_alelos        numeric check (gen_alelos >= 0),
  gen_marcador      text,
  notas             text,
  ejemplo           boolean not null default false,
  eliminado         boolean not null default false,
  geom              extensions.geometry(Point, 4326) generated always as (
                      case when lat is not null and lon is not null
                           then extensions.st_setsrid(extensions.st_makepoint(lon, lat), 4326) end
                    ) stored,
  limite            extensions.geometry(MultiPolygon, 4326),   -- opcional: se dibuja en QGIS
  creado            timestamptz default now(),
  creado_por        uuid,
  actualizado       timestamptz not null default now(),
  actualizado_por   uuid
);

-- ARBOLES: cada individuo marcado en campo
create table if not exists public.arboles (
  id                uuid primary key default extensions.gen_random_uuid(),
  zona_id           uuid not null references public.zonas(id),
  codigo            text not null check (length(trim(codigo)) > 0),
  especie           text,
  forma             text,
  espinas           text,
  foliolo_mm        numeric check (foliolo_mm > 0),
  pinnas            numeric check (pinnas > 0),
  edad_estimada     numeric check (edad_estimada > 0),
  lat               double precision check (lat between -90 and 90),
  lon               double precision check (lon between -180 and 180),
  muestra_adn       text,
  grupo_genetico    text,
  haplotipo         text,
  notas             text,
  ejemplo           boolean not null default false,
  eliminado         boolean not null default false,
  geom              extensions.geometry(Point, 4326) generated always as (
                      case when lat is not null and lon is not null
                           then extensions.st_setsrid(extensions.st_makepoint(lon, lat), 4326) end
                    ) stored,
  creado            timestamptz default now(),
  creado_por        uuid,
  actualizado       timestamptz not null default now(),
  actualizado_por   uuid
);

-- MEDICIONES: una fila por árbol y visita de campo
create table if not exists public.mediciones (
  id                uuid primary key default extensions.gen_random_uuid(),
  arbol_id          uuid not null references public.arboles(id),
  fecha             date not null,
  dap_cm            numeric check (dap_cm > 0 and dap_cm < 500),
  altura_m          numeric check (altura_m >= 0 and altura_m < 60),
  copa_m            numeric check (copa_m >= 0 and copa_m < 80),
  sanidad           smallint check (sanidad between 0 and 3),
  afe_cm2_g         numeric check (afe_cm2_g > 0),
  spad              numeric check (spad >= 0),
  psi_mpa           numeric check (psi_mpa <= 0),
  vainas_kg         numeric check (vainas_kg >= 0),
  notas             text,
  ejemplo           boolean not null default false,
  eliminado         boolean not null default false,
  creado            timestamptz default now(),
  creado_por        uuid,
  actualizado       timestamptz not null default now(),
  actualizado_por   uuid
);

-- Índices
create index if not exists zonas_actualizado       on public.zonas (actualizado);
create index if not exists arboles_actualizado     on public.arboles (actualizado);
create index if not exists arboles_zona            on public.arboles (zona_id);
create index if not exists mediciones_actualizado  on public.mediciones (actualizado);
create index if not exists mediciones_arbol_fecha  on public.mediciones (arbol_id, fecha);
create index if not exists zonas_geom              on public.zonas using gist (geom);
create index if not exists arboles_geom            on public.arboles using gist (geom);
-- Un código de árbol no se repite dentro de la misma zona
create unique index if not exists arboles_codigo_por_zona
  on public.arboles (zona_id, lower(codigo)) where not eliminado;

-- Disparadores de marca de cambio
drop trigger if exists marcar_zonas on public.zonas;
create trigger marcar_zonas before insert or update on public.zonas
  for each row execute function public.marcar_cambio();
drop trigger if exists marcar_arboles on public.arboles;
create trigger marcar_arboles before insert or update on public.arboles
  for each row execute function public.marcar_cambio();
drop trigger if exists marcar_mediciones on public.mediciones;
create trigger marcar_mediciones before insert or update on public.mediciones
  for each row execute function public.marcar_cambio();


-- ---------------------------------------------------------------------
-- 4. SEGURIDAD (Row Level Security)
--    Ven los datos los lectores, editores y administradores; una cuenta
--    pendiente no ve nada hasta que la aprueben. Editores y
--    administradores escriben; solo los administradores borran.
--    Cada persona ve su propio perfil; los administradores ven todos.
-- ---------------------------------------------------------------------
alter table public.perfiles   enable row level security;
alter table public.zonas      enable row level security;
alter table public.arboles    enable row level security;
alter table public.mediciones enable row level security;

drop policy if exists "ver perfiles"        on public.perfiles;
drop policy if exists "admin cambia roles"  on public.perfiles;
create policy "ver perfiles" on public.perfiles
  for select to authenticated using (id = auth.uid() or public.es_admin());
create policy "admin cambia roles" on public.perfiles
  for update to authenticated using (public.es_admin()) with check (public.es_admin());

do $$
declare t text;
begin
  foreach t in array array['zonas','arboles','mediciones'] loop
    execute format('drop policy if exists "leer" on public.%I', t);
    execute format('drop policy if exists "crear" on public.%I', t);
    execute format('drop policy if exists "editar" on public.%I', t);
    execute format('drop policy if exists "borrar" on public.%I', t);
    execute format('create policy "leer" on public.%I for select to authenticated using (public.puede_leer())', t);
    execute format('create policy "crear" on public.%I for insert to authenticated with check (public.puede_editar())', t);
    execute format('create policy "editar" on public.%I for update to authenticated using (public.puede_editar()) with check (public.puede_editar())', t);
    execute format('create policy "borrar" on public.%I for delete to authenticated using (public.es_admin())', t);
  end loop;
end $$;

revoke all on public.perfiles, public.zonas, public.arboles, public.mediciones from anon;
grant select, insert, update, delete on public.zonas, public.arboles, public.mediciones to authenticated;
grant select, update on public.perfiles to authenticated;


-- ---------------------------------------------------------------------
-- 5. VISTAS DE ANÁLISIS
--    Se pueden abrir en Supabase, exportar a Excel o cargar en QGIS.
-- ---------------------------------------------------------------------

-- Crecimiento de cada árbol entre su primera y su última medición de DAP
create or replace view public.v_crecimiento_arboles
with (security_invoker = true) as
with m as (
  select arbol_id, fecha, dap_cm,
         row_number() over (partition by arbol_id order by fecha asc,  creado asc)  as primero,
         row_number() over (partition by arbol_id order by fecha desc, creado desc) as ultimo,
         count(*)     over (partition by arbol_id)                                   as n
  from public.mediciones
  where not eliminado and dap_cm is not null
),
par as (
  select a.arbol_id, a.n,
         a.fecha as fecha_inicial, a.dap_cm as dap_inicial,
         b.fecha as fecha_final,   b.dap_cm as dap_final,
         (b.fecha - a.fecha) / 365.25 as anios
  from m a
  join m b on b.arbol_id = a.arbol_id and b.ultimo = 1
  where a.primero = 1
)
select ar.id            as arbol_id,
       ar.codigo,
       ar.zona_id,
       z.nombre         as zona,
       ar.especie,
       ar.grupo_genetico,
       coalesce(p.n, 0) as mediciones_dap,
       p.fecha_inicial,
       p.fecha_final,
       round(p.anios, 2)       as anios,
       p.dap_inicial,
       p.dap_final,
       case when p.anios >= 0.5
            then round((p.dap_final - p.dap_inicial) / p.anios, 3) end           as crec_dap_cm_anio,
       case when p.anios >= 0.5
            then round(pi()::numeric / 4 * (p.dap_final ^ 2 - p.dap_inicial ^ 2) / p.anios, 2) end
                                                                                  as crec_area_basal_cm2_anio,
       ar.geom
from public.arboles ar
join public.zonas z on z.id = ar.zona_id
left join par p on p.arbol_id = ar.id
where not ar.eliminado and not z.eliminado;

-- Resumen de población y crecimiento por zona
create or replace view public.v_resumen_zonas
with (security_invoker = true) as
with ult as (
  select distinct on (arbol_id) arbol_id, dap_cm, altura_m, copa_m
  from public.mediciones
  where not eliminado and dap_cm is not null
  order by arbol_id, fecha desc, creado desc
),
san as (
  select distinct on (arbol_id) arbol_id, sanidad
  from public.mediciones
  where not eliminado and sanidad is not null
  order by arbol_id, fecha desc, creado desc
)
select z.id               as zona_id,
       z.nombre,
       z.tipo,
       z.region,
       z.area_ha,
       z.precipitacion_mm,
       z.napa_m,
       z.suelo,
       z.salinidad,
       z.pastoreo,
       z.plagas,
       count(a.id)                                                             as arboles,
       round(count(a.id) / nullif(z.area_ha, 0), 1)                            as densidad_arb_ha,
       round(sum(pi()::numeric / 4 * (u.dap_cm / 100) ^ 2) / nullif(z.area_ha, 0), 3)
                                                                               as area_basal_m2_ha,
       round(avg(u.dap_cm), 1)                                                 as dap_medio_cm,
       round(avg(u.altura_m), 1)                                               as altura_media_m,
       round(avg(u.copa_m), 1)                                                 as copa_media_m,
       round(avg(c.crec_dap_cm_anio), 3)                                       as crec_dap_medio_cm_anio,
       round(100.0 * count(*) filter (where s.sanidad = 0) / nullif(count(s.sanidad), 0), 1)
                                                                               as sanos_pct,
       z.gen_he,
       z.gen_ho,
       z.geom
from public.zonas z
left join public.arboles a            on a.zona_id = z.id and not a.eliminado
left join ult u                       on u.arbol_id = a.id
left join san s                       on s.arbol_id = a.id
left join public.v_crecimiento_arboles c on c.arbol_id = a.id
where not z.eliminado
group by z.id;

revoke all on public.v_crecimiento_arboles, public.v_resumen_zonas from anon;
grant select on public.v_crecimiento_arboles, public.v_resumen_zonas to authenticated;

-- Fin del esquema
