-- ============================================================
--  ObraTrack — Supabase Schema v2.0 (IDEMPOTENTE)
--  Seguro para ejecutar múltiples veces sin errores.
-- ============================================================

create extension if not exists "uuid-ossp";

-- ── TABLAS (IF NOT EXISTS) ────────────────────────────────────

create table if not exists proyectos (
  id              uuid primary key default uuid_generate_v4(),
  nombre          text not null,
  descripcion     text,
  direccion       text,
  fecha_inicio    date,
  color           text default '#E86A2B',
  excluir_terreno boolean default true,
  moneda_base     text default 'ARS',
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create table if not exists proyecto_usuarios (
  id          uuid primary key default uuid_generate_v4(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  user_id     uuid references auth.users(id) on delete cascade,
  rol         text not null check (rol in ('admin', 'viewer')) default 'viewer',
  created_at  timestamptz default now(),
  unique(proyecto_id, user_id)
);

create table if not exists user_preferences (
  user_id              uuid primary key references auth.users(id) on delete cascade,
  tema                 text default 'light' check (tema in ('light', 'dark')),
  cotizacion_fuente    text default 'infodolar_cba' check (
                         cotizacion_fuente in ('infodolar_cba', 'blue_bsas', 'manual')
                       ),
  proyecto_activo_id   uuid references proyectos(id),
  created_at           timestamptz default now(),
  updated_at           timestamptz default now()
);

create table if not exists personas (
  id          uuid primary key default uuid_generate_v4(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  nombre      text not null,
  rol         text not null check (rol in ('dueno', 'contratista')),
  activo      boolean default true,
  notas       text,
  created_at  timestamptz default now()
);

create table if not exists tags (
  id          uuid primary key default uuid_generate_v4(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  nombre      text not null,
  color       text default '#8E8E93',
  created_at  timestamptz default now(),
  unique(proyecto_id, nombre)
);

create table if not exists gastos (
  id                  uuid primary key default uuid_generate_v4(),
  proyecto_id         uuid references proyectos(id) on delete cascade,
  persona_id          uuid references personas(id),
  tipo                text not null check (tipo in ('compra', 'pago_mo', 'terreno')),
  descripcion         text not null,
  proveedor           text,
  monto_ars           numeric(14,2) not null,
  cotizacion_usd      numeric(10,2) not null,
  cotizacion_fuente   text not null check (
                        cotizacion_fuente in ('infodolar_cba', 'blue_bsas', 'manual')
                      ) default 'infodolar_cba',
  monto_usd           numeric(14,2) generated always as (monto_ars / cotizacion_usd) stored,
  fecha               date not null default current_date,
  factura_url         text,
  notas               text,
  tags                text[] default '{}',
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

create table if not exists pozo (
  id          uuid primary key default uuid_generate_v4(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  de_persona  text not null,
  a_destino   text not null,
  monto_ars   numeric(14,2) not null,
  descripcion text,
  fecha       date not null default current_date,
  created_at  timestamptz default now()
);

-- ── ÍNDICES (IF NOT EXISTS) ───────────────────────────────────

create index if not exists idx_gastos_proyecto_fecha on gastos(proyecto_id, fecha desc);
create index if not exists idx_gastos_proyecto_tipo  on gastos(proyecto_id, tipo);
create index if not exists idx_gastos_persona        on gastos(persona_id);
create index if not exists idx_pozo_proyecto_fecha   on pozo(proyecto_id, fecha desc);
create index if not exists idx_personas_proyecto     on personas(proyecto_id);

-- ── ROW LEVEL SECURITY ────────────────────────────────────────

alter table proyectos         enable row level security;
alter table proyecto_usuarios enable row level security;
alter table user_preferences  enable row level security;
alter table personas          enable row level security;
alter table tags              enable row level security;
alter table gastos            enable row level security;
alter table pozo              enable row level security;

-- ── FUNCIONES HELPER (CREATE OR REPLACE = idempotente) ────────

create or replace function tiene_acceso(pid uuid)
returns boolean language sql security definer as $$
  select exists (
    select 1 from proyecto_usuarios
    where proyecto_id = pid and user_id = auth.uid()
  );
$$;

create or replace function es_admin(pid uuid)
returns boolean language sql security definer as $$
  select exists (
    select 1 from proyecto_usuarios
    where proyecto_id = pid and user_id = auth.uid() and rol = 'admin'
  );
$$;

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create or replace function seed_proyecto(pid uuid)
returns void language plpgsql as $$
begin
  insert into tags(proyecto_id, nombre, color) values
    (pid, 'materiales',   '#378ADD'),
    (pid, 'herramientas', '#1D9E75'),
    (pid, 'electricidad', '#E86A2B'),
    (pid, 'plomería',     '#534AB7'),
    (pid, 'flete',        '#888780'),
    (pid, 'expensas',     '#BA7517'),
    (pid, 'varios',       '#8E8E93')
  on conflict (proyecto_id, nombre) do nothing;
end;
$$;

-- ── POLÍTICAS RLS (drop if exists + recreate = idempotente) ───

drop policy if exists "ver proyectos propios"    on proyectos;
drop policy if exists "admin crea proyectos"     on proyectos;
drop policy if exists "admin edita proyecto"     on proyectos;
drop policy if exists "admin elimina proyecto"   on proyectos;
create policy "ver proyectos propios"    on proyectos for select using (tiene_acceso(id));
create policy "admin crea proyectos"     on proyectos for insert with check (true);
create policy "admin edita proyecto"     on proyectos for update using (es_admin(id));
create policy "admin elimina proyecto"   on proyectos for delete using (es_admin(id));

drop policy if exists "ver miembros"             on proyecto_usuarios;
drop policy if exists "admin gestiona miembros"  on proyecto_usuarios;
create policy "ver miembros"             on proyecto_usuarios for select using (tiene_acceso(proyecto_id));
create policy "admin gestiona miembros"  on proyecto_usuarios for all    using (es_admin(proyecto_id));

drop policy if exists "solo propio"              on user_preferences;
create policy "solo propio"              on user_preferences  for all    using (user_id = auth.uid());

drop policy if exists "ver personas"             on personas;
drop policy if exists "admin gestiona personas"  on personas;
create policy "ver personas"             on personas for select using (tiene_acceso(proyecto_id));
create policy "admin gestiona personas"  on personas for all    using (es_admin(proyecto_id));

drop policy if exists "ver tags"                 on tags;
drop policy if exists "admin gestiona tags"      on tags;
create policy "ver tags"                 on tags for select using (tiene_acceso(proyecto_id));
create policy "admin gestiona tags"      on tags for all    using (es_admin(proyecto_id));

drop policy if exists "ver gastos"               on gastos;
drop policy if exists "cargar gastos"            on gastos;
drop policy if exists "editar gastos"            on gastos;
drop policy if exists "admin elimina gastos"     on gastos;
create policy "ver gastos"               on gastos for select using (tiene_acceso(proyecto_id));
create policy "cargar gastos"            on gastos for insert with check (tiene_acceso(proyecto_id));
create policy "editar gastos"            on gastos for update using (tiene_acceso(proyecto_id));
create policy "admin elimina gastos"     on gastos for delete using (es_admin(proyecto_id));

drop policy if exists "ver pozo"                 on pozo;
drop policy if exists "cargar pozo"              on pozo;
drop policy if exists "admin elimina pozo"       on pozo;
create policy "ver pozo"                 on pozo for select using (tiene_acceso(proyecto_id));
create policy "cargar pozo"              on pozo for insert with check (tiene_acceso(proyecto_id));
create policy "admin elimina pozo"       on pozo for delete using (es_admin(proyecto_id));

-- ── TRIGGERS (drop + recreate = idempotente) ─────────────────

drop trigger if exists trg_proyectos_updated on proyectos;
create trigger trg_proyectos_updated
  before update on proyectos
  for each row execute function set_updated_at();

drop trigger if exists trg_gastos_updated on gastos;
create trigger trg_gastos_updated
  before update on gastos
  for each row execute function set_updated_at();

-- ── FIN — seguro para re-ejecutar en cualquier momento ────────
