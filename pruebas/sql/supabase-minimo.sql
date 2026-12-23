-- =====================================================================
--  Lo mínimo de Supabase que usa supabase/esquema.sql, para probarlo en
--  un Postgres común (PGlite en las pruebas): el esquema auth con su
--  tabla de usuarios y auth.uid(), y los roles anon y authenticated.
--  La sesión de una persona se simula con request.jwt.claim.sub, que es
--  lo que Supabase rellena a partir del token de cada petición.
-- =====================================================================
create schema if not exists auth;
create table if not exists auth.users (
  id                 uuid primary key,
  email              text,
  raw_user_meta_data jsonb not null default '{}'
);
create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;

create schema if not exists extensions;
grant usage on schema public, auth, extensions to anon, authenticated;
