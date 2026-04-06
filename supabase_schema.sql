-- ============================================================
--  ObraTrack — Supabase Schema v1.0
--  Córdoba, Argentina · Multi-tenant · Roles admin/viewer
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROYECTOS (tenants)
-- ============================================================
create table proyectos (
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

-- ============================================================
-- USUARIOS DEL PROYECTO (roles: admin | viewer)
-- ============================================================
create table proyecto_usuarios (
  id          uuid primary key default uuid_generate_v4(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  user_id     uuid references auth.users(id) on delete cascade,
  rol         text not null check (rol in ('admin', 'viewer')) default 'viewer',
  created_at  timestamptz default now(),
  unique(proyecto_id, user_id)
);

-- ============================================================
-- PREFERENCIAS DE USUARIO
-- ============================================================
create table user_preferences (
  user_id              uuid primary key references auth.users(id) on delete cascade,
  tema                 text default 'light' check (tema in ('light', 'dark')),
  cotizacion_fuente    text default 'infodolar_cba' check (
                         cotizacion_fuente in ('infodolar_cba', 'blue_bsas', 'manual')
                       ),
  proyecto_activo_id   uuid references proyectos(id),
  created_at           timestamptz default now(),
  updated_at           timestamptz default now()
);

-- ============================================================
-- PERSONAS (dueños y contratistas por proyecto)
-- ============================================================
create table personas (
  id          uuid primary key default uuid_generate_v4(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  nombre      text not null,
  rol         text not null check (rol in ('dueno', 'contratista')),
  activo      boolean default true,
  notas       text,
  created_at  timestamptz default now()
);

-- ============================================================
-- TAGS DE GASTO
-- ============================================================
create table tags (
  id          uuid primary key default uuid_generate_v4(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  nombre      text not null,
  color       text default '#8E8E93',
  created_at  timestamptz default now(),
  unique(proyecto_id, nombre)
);

-- ============================================================
-- GASTOS (compras + pagos MO)
-- ============================================================
create table gastos (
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

-- ============================================================
-- POZO (préstamos y movimientos entre personas)
-- ============================================================
create table pozo (
  id          uuid primary key default uuid_generate_v4(),
  proyecto_id uuid references proyectos(id) on delete cascade,
  de_persona  text not null,
  a_destino   text not null,
  monto_ars   numeric(14,2) not null,
  descripcion text,
  fecha       date not null default current_date,
  created_at  timestamptz default now()
);

-- ============================================================
-- ÍNDICES
-- ============================================================
create index on gastos(proyecto_id, fecha desc);
create index on gastos(proyecto_id, tipo);
create index on gastos(persona_id);
create index on pozo(proyecto_id, fecha desc);
create index on personas(proyecto_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table proyectos          enable row level security;
alter table proyecto_usuarios  enable row level security;
alter table user_preferences   enable row level security;
alter table personas           enable row level security;
alter table tags               enable row level security;
alter table gastos             enable row level security;
alter table pozo               enable row level security;

-- Helper: ¿el usuario actual tiene acceso al proyecto?
create or replace function tiene_acceso(pid uuid)
returns boolean language sql security definer as $$
  select exists (
    select 1 from proyecto_usuarios
    where proyecto_id = pid and user_id = auth.uid()
  );
$$;

-- Helper: ¿el usuario actual es admin del proyecto?
create or replace function es_admin(pid uuid)
returns boolean language sql security definer as $$
  select exists (
    select 1 from proyecto_usuarios
    where proyecto_id = pid and user_id = auth.uid() and rol = 'admin'
  );
$$;

-- proyectos
create policy "ver proyectos propios" on proyectos
  for select using (tiene_acceso(id));
create policy "admin crea proyectos" on proyectos
  for insert with check (true);
create policy "admin edita proyecto" on proyectos
  for update using (es_admin(id));
create policy "admin elimina proyecto" on proyectos
  for delete using (es_admin(id));

-- proyecto_usuarios
create policy "ver miembros" on proyecto_usuarios
  for select using (tiene_acceso(proyecto_id));
create policy "admin gestiona miembros" on proyecto_usuarios
  for all using (es_admin(proyecto_id));

-- user_preferences
create policy "solo propio" on user_preferences
  for all using (user_id = auth.uid());

-- personas
create policy "ver personas" on personas
  for select using (tiene_acceso(proyecto_id));
create policy "admin gestiona personas" on personas
  for all using (es_admin(proyecto_id));

-- tags
create policy "ver tags" on tags
  for select using (tiene_acceso(proyecto_id));
create policy "admin gestiona tags" on tags
  for all using (es_admin(proyecto_id));

-- gastos
create policy "ver gastos" on gastos
  for select using (tiene_acceso(proyecto_id));
create policy "cargar gastos" on gastos
  for insert with check (tiene_acceso(proyecto_id));
create policy "editar gastos" on gastos
  for update using (tiene_acceso(proyecto_id));
create policy "admin elimina gastos" on gastos
  for delete using (es_admin(proyecto_id));

-- pozo
create policy "ver pozo" on pozo
  for select using (tiene_acceso(proyecto_id));
create policy "cargar pozo" on pozo
  for insert with check (tiene_acceso(proyecto_id));
create policy "admin elimina pozo" on pozo
  for delete using (es_admin(proyecto_id));

-- ============================================================
-- TRIGGER: updated_at automático
-- ============================================================
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger trg_proyectos_updated
  before update on proyectos
  for each row execute function set_updated_at();

create trigger trg_gastos_updated
  before update on gastos
  for each row execute function set_updated_at();

-- ============================================================
-- DATOS SEMILLA (tags por defecto para proyecto nuevo)
-- ============================================================
-- Se insertan vía función al crear un proyecto nuevo desde la app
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
    (pid, 'varios',       '#8E8E93');
end;
$$;
