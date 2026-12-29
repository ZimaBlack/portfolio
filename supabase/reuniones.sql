-- ─────────────────────────────────────────────────────────────────────────────
-- Reuniones · ZMA BLK
-- Reservas de una reunión para hablar del sistema de turnos.
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a correr sin
-- perder reservas (solo recrea funciones y permisos).
--
-- Antes de correrlo: cambiá TU-CORREO@EJEMPLO.COM (más abajo) por el correo
-- con el que vas a entrar a /reunion/admin/.
--
-- Seguridad:
--  · Las tablas viven en el esquema "reunion", que la API pública no expone.
--    Desde la web solo se llega a través de las funciones de abajo.
--  · RLS activado en todas las tablas y sin políticas: nadie con la clave
--    pública puede leer ni escribir una tabla directamente.
--  · Un visitante solo ve qué horarios están libres (nunca datos de otros) y
--    puede reservar uno; la base valida horario, anticipación y límites.
--  · Dos reservas no pueden pisarse: lo impide una restricción de la base,
--    también si dos personas eligen el mismo horario a la vez.
--  · Ver y gestionar reservas exige iniciar sesión con un correo de
--    reunion.admins.
-- ─────────────────────────────────────────────────────────────────────────────

create schema if not exists reunion;
revoke all on schema reunion from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on schema reunion from anon, authenticated';
  end if;
end $$;

-- Ajustes generales (una sola fila)
create table if not exists reunion.ajustes (
  id               boolean primary key default true check (id),
  zona             text    not null default 'America/Argentina/Mendoza',
  duracion_min     int     not null default 30  check (duracion_min between 10 and 180),
  anticipacion_min int     not null default 180 check (anticipacion_min between 0 and 10080), -- reservar con al menos 3 h
  dias_adelante    int     not null default 30  check (dias_adelante between 1 and 120),
  max_por_correo   int     not null default 2   check (max_por_correo between 1 and 20),     -- reservas futuras por correo
  max_por_hora     int     not null default 12  check (max_por_hora between 1 and 500)       -- reservas nuevas por hora, en total
);
insert into reunion.ajustes default values on conflict do nothing;

-- Franjas semanales: dia 1 = lunes … 7 = domingo, hora de Mendoza
create table if not exists reunion.franjas (
  id    bigint generated always as identity primary key,
  dia   smallint not null check (dia between 1 and 7),
  desde time     not null,
  hasta time     not null,
  check (hasta > desde)
);
insert into reunion.franjas (dia, desde, hasta)
select d, f.desde, f.hasta
from generate_series(1, 5) d,                       -- lunes a viernes
     (values (time '10:00', time '13:00'),           -- mañana
             (time '16:00', time '19:00')) f(desde, hasta) -- tarde
where not exists (select 1 from reunion.franjas);

-- Días u horas sin reuniones (vacaciones, feriados…)
create table if not exists reunion.bloqueos (
  id     bigint generated always as identity primary key,
  desde  timestamptz not null,
  hasta  timestamptz not null,
  motivo text check (motivo is null or char_length(motivo) <= 120),
  check (hasta > desde)
);

-- Reservas
create table if not exists reunion.reservas (
  id       uuid primary key default gen_random_uuid(),
  inicio   timestamptz not null,
  fin      timestamptz not null,
  nombre   text not null check (char_length(nombre) between 2 and 80),
  correo   text not null check (char_length(correo) <= 120 and correo ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  telefono text check (telefono is null or char_length(telefono) <= 30),
  negocio  text check (negocio  is null or char_length(negocio)  <= 80),
  mensaje  text check (mensaje  is null or char_length(mensaje)  <= 600),
  estado   text not null default 'pendiente' check (estado in ('pendiente', 'confirmada', 'hecha', 'cancelada')),
  creada   timestamptz not null default now(),
  check (fin > inicio),
  -- Nunca dos reservas activas que se pisen, aunque lleguen al mismo tiempo
  constraint reservas_sin_superponer exclude using gist (tstzrange(inicio, fin) with &&) where (estado <> 'cancelada')
);
create index if not exists reservas_inicio on reunion.reservas (inicio);
create index if not exists reservas_correo on reunion.reservas (lower(correo));

-- Quién puede entrar al panel
create table if not exists reunion.admins (
  correo text primary key check (correo = lower(correo))
);
insert into reunion.admins (correo) values (lower('TU-CORREO@EJEMPLO.COM')) on conflict do nothing;

alter table reunion.ajustes  enable row level security;
alter table reunion.franjas  enable row level security;
alter table reunion.bloqueos enable row level security;
alter table reunion.reservas enable row level security;
alter table reunion.admins   enable row level security;

-- ─── Funciones públicas ──────────────────────────────────────────────────────

-- Horarios libres entre dos fechas (solo devuelve horas, nunca datos de nadie)
create or replace function public.reunion_disponibles(p_desde date, p_hasta date)
returns table (inicio timestamptz)
language sql stable security definer set search_path = ''
as $$
  with a as (select * from reunion.ajustes limit 1),
  hoy as (select (now() at time zone a.zona)::date as d from a),
  dias as (
    select g::date as dia
    from a, hoy,
         generate_series(greatest(coalesce(p_desde, hoy.d), hoy.d),
                         least(coalesce(p_hasta, hoy.d + a.dias_adelante), hoy.d + a.dias_adelante),
                         interval '1 day') g
  ),
  turnos as (
    select ((dias.dia + f.desde + make_interval(mins => k * a.duracion_min)) at time zone a.zona) as inicio,
           a.duracion_min
    from a, dias
    join reunion.franjas f on f.dia = extract(isodow from dias.dia)
    cross join lateral generate_series(0, floor(extract(epoch from (f.hasta - f.desde)) / 60 / a.duracion_min)::int - 1) k
  )
  select t.inicio
  from turnos t, a
  where t.inicio >= now() + make_interval(mins => a.anticipacion_min)
    and not exists (select 1 from reunion.reservas r
                    where r.estado <> 'cancelada'
                      and tstzrange(r.inicio, r.fin) && tstzrange(t.inicio, t.inicio + make_interval(mins => t.duracion_min)))
    and not exists (select 1 from reunion.bloqueos b
                    where tstzrange(b.desde, b.hasta) && tstzrange(t.inicio, t.inicio + make_interval(mins => t.duracion_min)))
  order by t.inicio;
$$;

-- Reservar un horario libre
create or replace function public.reunion_reservar(
  p_inicio timestamptz, p_nombre text, p_correo text,
  p_telefono text default null, p_negocio text default null, p_mensaje text default null)
returns timestamptz
language plpgsql volatile security definer set search_path = ''
as $$
declare
  a reunion.ajustes;
  v_correo text := lower(btrim(coalesce(p_correo, '')));
  v_dia date;
begin
  select * into a from reunion.ajustes limit 1;
  if p_inicio is null then
    raise exception using errcode = 'P0001', message = 'horario_no_disponible';
  end if;
  v_dia := (p_inicio at time zone a.zona)::date;

  if not exists (select 1 from public.reunion_disponibles(v_dia, v_dia) d where d.inicio = p_inicio) then
    raise exception using errcode = 'P0001', message = 'horario_no_disponible';
  end if;

  if (select count(*) from reunion.reservas r
      where lower(r.correo) = v_correo and r.estado in ('pendiente', 'confirmada') and r.inicio > now()) >= a.max_por_correo then
    raise exception using errcode = 'P0001', message = 'demasiadas_reservas';
  end if;

  if (select count(*) from reunion.reservas r where r.creada > now() - interval '1 hour') >= a.max_por_hora then
    raise exception using errcode = 'P0001', message = 'muchas_solicitudes';
  end if;

  begin
    insert into reunion.reservas (inicio, fin, nombre, correo, telefono, negocio, mensaje)
    values (p_inicio, p_inicio + make_interval(mins => a.duracion_min),
            btrim(p_nombre), v_correo,
            nullif(btrim(p_telefono), ''), nullif(btrim(p_negocio), ''), nullif(btrim(p_mensaje), ''));
  exception
    when exclusion_violation then
      raise exception using errcode = 'P0001', message = 'horario_no_disponible';
    when check_violation then
      raise exception using errcode = 'P0001', message = 'datos_invalidos';
  end;

  return p_inicio;
end;
$$;

-- ─── Funciones del panel (solo con sesión iniciada y correo en reunion.admins) ─

create or replace function public.reunion_es_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from reunion.admins
                 where correo = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;

create or replace function public.reunion_admin_reservas(p_desde date default null)
returns table (id uuid, inicio timestamptz, fin timestamptz, nombre text, correo text,
               telefono text, negocio text, mensaje text, estado text, creada timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.reunion_es_admin() then
    raise exception using errcode = '42501', message = 'no_autorizado';
  end if;
  return query
    select r.id, r.inicio, r.fin, r.nombre, r.correo, r.telefono, r.negocio, r.mensaje, r.estado, r.creada
    from reunion.reservas r
    where r.fin >= coalesce(p_desde::timestamptz, now() - interval '1 day')
    order by r.inicio;
end;
$$;

create or replace function public.reunion_admin_estado(p_id uuid, p_estado text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not public.reunion_es_admin() then
    raise exception using errcode = '42501', message = 'no_autorizado';
  end if;
  update reunion.reservas set estado = p_estado where id = p_id;
exception
  when exclusion_violation then
    raise exception using errcode = 'P0001', message = 'horario_ocupado';
  when check_violation then
    raise exception using errcode = 'P0001', message = 'datos_invalidos';
end;
$$;

create or replace function public.reunion_admin_bloqueos()
returns table (id bigint, desde timestamptz, hasta timestamptz, motivo text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.reunion_es_admin() then
    raise exception using errcode = '42501', message = 'no_autorizado';
  end if;
  return query select b.id, b.desde, b.hasta, b.motivo from reunion.bloqueos b
               where b.hasta > now() order by b.desde;
end;
$$;

-- Bloquea un día entero (hora de Mendoza)
create or replace function public.reunion_admin_bloquear_dia(p_dia date, p_motivo text default null)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare z text;
begin
  if not public.reunion_es_admin() then
    raise exception using errcode = '42501', message = 'no_autorizado';
  end if;
  select zona into z from reunion.ajustes limit 1;
  insert into reunion.bloqueos (desde, hasta, motivo)
  values (p_dia::timestamp at time zone z, (p_dia + 1)::timestamp at time zone z, nullif(btrim(p_motivo), ''));
end;
$$;

create or replace function public.reunion_admin_desbloquear(p_id bigint)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not public.reunion_es_admin() then
    raise exception using errcode = '42501', message = 'no_autorizado';
  end if;
  delete from reunion.bloqueos where id = p_id;
end;
$$;

-- ─── Permisos: nada por defecto, y solo lo justo para cada rol ───────────────
revoke all on all tables in schema reunion from public;
revoke execute on function
  public.reunion_disponibles(date, date),
  public.reunion_reservar(timestamptz, text, text, text, text, text),
  public.reunion_es_admin(),
  public.reunion_admin_reservas(date),
  public.reunion_admin_estado(uuid, text),
  public.reunion_admin_bloqueos(),
  public.reunion_admin_bloquear_dia(date, text),
  public.reunion_admin_desbloquear(bigint)
from public;

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on all tables in schema reunion from anon, authenticated';
    execute 'revoke execute on function
      public.reunion_disponibles(date, date),
      public.reunion_reservar(timestamptz, text, text, text, text, text),
      public.reunion_es_admin(),
      public.reunion_admin_reservas(date),
      public.reunion_admin_estado(uuid, text),
      public.reunion_admin_bloqueos(),
      public.reunion_admin_bloquear_dia(date, text),
      public.reunion_admin_desbloquear(bigint)
    from anon, authenticated';
    -- Visitantes: ver horarios libres y reservar
    execute 'grant execute on function public.reunion_disponibles(date, date) to anon, authenticated';
    execute 'grant execute on function public.reunion_reservar(timestamptz, text, text, text, text, text) to anon, authenticated';
    -- Panel: solo con sesión iniciada (y cada función vuelve a revisar el correo)
    execute 'grant execute on function
      public.reunion_es_admin(),
      public.reunion_admin_reservas(date),
      public.reunion_admin_estado(uuid, text),
      public.reunion_admin_bloqueos(),
      public.reunion_admin_bloquear_dia(date, text),
      public.reunion_admin_desbloquear(bigint)
    to authenticated';
  end if;
end $$;
