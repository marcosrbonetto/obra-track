-- ============================================================
--  ObraTrack — Sprint 2: Migration SQL
--  Importa datos reales de Duplex 1 y Brisas desde Excel
--  Ejecutar DESPUÉS del schema base (supabase_schema.sql)
-- ============================================================

-- INSTRUCCIONES:
-- 1. Reemplazá USER_ID con tu UUID de auth.users
--    (lo encontrás en Supabase → Authentication → Users)
-- 2. Ejecutá este script en el SQL Editor de Supabase
-- 3. Alternativamente usá el script JS de migración (migration.js)
--    que lo hace automáticamente con tu sesión activa

-- ─── Variables (reemplazá estos valores) ─────────────────────
-- Tu user_id de Supabase Auth:
-- SELECT id FROM auth.users WHERE email = 'tu@email.com';

DO $$
DECLARE
  v_user_id    uuid := 'REEMPLAZAR_CON_TU_USER_ID';
  v_proj1_id   uuid := uuid_generate_v4();
  v_proj3_id   uuid := uuid_generate_v4();
  v_marcos1    uuid := uuid_generate_v4();
  v_ricardo1   uuid := uuid_generate_v4();
  v_marcos3    uuid := uuid_generate_v4();
BEGIN

-- ─── PROYECTO: Duplex 1 ───────────────────────────────────────
INSERT INTO proyectos(id, nombre, descripcion, direccion, fecha_inicio, color, excluir_terreno)
VALUES (v_proj1_id, 'Duplex 1', 'Cuestas Mza 129 lote 16', 'Cuestas, Córdoba', '2024-04-30', '#E86A2B', true);

INSERT INTO proyecto_usuarios(proyecto_id, user_id, rol)
VALUES (v_proj1_id, v_user_id, 'admin');

-- Personas Duplex 1
INSERT INTO personas(id, proyecto_id, nombre, rol)
VALUES
  (v_marcos1,  v_proj1_id, 'Marcos',  'dueno'),
  (v_ricardo1, v_proj1_id, 'Ricardo', 'dueno');

-- Tags Duplex 1
PERFORM seed_proyecto(v_proj1_id);

-- ─── PROYECTO: Brisas ────────────────────────────────────────
INSERT INTO proyectos(id, nombre, descripcion, direccion, fecha_inicio, color, excluir_terreno)
VALUES (v_proj3_id, 'Brisas', 'Brisas Mza 15 lote 11', 'Brisas, Córdoba', '2025-03-20', '#1D9E75', true);

INSERT INTO proyecto_usuarios(proyecto_id, user_id, rol)
VALUES (v_proj3_id, v_user_id, 'admin');

INSERT INTO personas(id, proyecto_id, nombre, rol)
VALUES (v_marcos3, v_proj3_id, 'Marcos', 'dueno');

PERFORM seed_proyecto(v_proj3_id);

-- ─── GASTOS: Duplex 1 (muestra — ver migration.js para completo) ─
-- Los 304 gastos se insertan mejor vía migration.js desde la app
-- Acá van los primeros 20 como ejemplo de formato:

INSERT INTO gastos(proyecto_id, persona_id, tipo, descripcion, proveedor, monto_ars, cotizacion_usd, cotizacion_fuente, fecha)
VALUES
  (v_proj1_id, v_ricardo1, 'terreno', 'Terreno Cuestas Mza 129 lote 16', NULL,      26617500.00, 1050.0, 'manual', '2024-04-30'),
  (v_proj1_id, v_ricardo1, 'compra',  'Comision y sellados',             NULL,       321300.00, 1050.0, 'manual', '2024-04-30'),
  (v_proj1_id, v_ricardo1, 'compra',  'Amojonamiento Manantiales',       NULL,       344718.00, 1100.0, 'manual', '2024-05-14'),
  (v_proj1_id, v_ricardo1, 'compra',  'Expensas',                        NULL,        53922.00, 1100.0, 'manual', '2024-05-15'),
  (v_proj1_id, v_ricardo1, 'compra',  'Planos',                          NULL,       653300.00, 1390.0, 'manual', '2024-07-18'),
  (v_proj1_id, v_ricardo1, 'compra',  'Expensas',                        NULL,        75900.00, 1380.0, 'manual', '2024-08-15'),
  (v_proj1_id, v_ricardo1, 'compra',  'Permiso de edificacion',          NULL,       432234.00, 1380.0, 'manual', '2024-08-16'),
  (v_proj1_id, v_ricardo1, 'pago_mo', 'Replanteo',                       NULL,        29366.40, 1380.0, 'manual', '2024-08-27'),
  (v_proj1_id, v_ricardo1, 'compra',  'Expensas y muni',                 NULL,        98225.00, 1270.0, 'manual', '2024-09-16'),
  (v_proj1_id, v_ricardo1, 'pago_mo', 'Movimiento de Suelo',    'Simon Construcciones', 863583.00, 1190.0, 'manual', '2024-10-22'),
  (v_proj1_id, v_marcos1,  'compra',  '2x Griferia monocomando cocina',  'Kubel - ML', 66490.00, 1132.0, 'manual', '2024-11-06'),
  (v_proj1_id, v_marcos1,  'compra',  '2x Griferias FV pampa ducha',     'Mercado libre', 371328.00, 1132.0, 'manual', '2024-11-06'),
  (v_proj1_id, v_marcos1,  'compra',  'Inodoro, bidet y vanitori',       'Darsie', 1931391.00, 1115.0, 'manual', '2024-11-07'),
  (v_proj1_id, v_marcos1,  'compra',  'Ceramico Arcadia + legno nogal',  'Darsie', 1063944.00, 1115.0, 'manual', '2024-11-13'),
  (v_proj1_id, v_marcos1,  'compra',  'ladrillo 6x13 4x18, hierro',      'Platea-Terralon', 984515.00, 1115.15, 'manual', '2024-11-27'),
  (v_proj1_id, v_marcos1,  'compra',  'Hormigon',                        'Platea-Terralon', 1733118.00, 1115.15, 'manual', '2024-11-27');

-- ─── GASTOS: Brisas ───────────────────────────────────────────
INSERT INTO gastos(proyecto_id, persona_id, tipo, descripcion, proveedor, monto_ars, cotizacion_usd, cotizacion_fuente, fecha)
VALUES
  (v_proj3_id, v_marcos3, 'terreno', 'Terreno Brisas Mza 15 lote 11',           NULL,       87000000.00, 1450.0, 'manual', '2025-03-20'),
  (v_proj3_id, v_marcos3, 'compra',  'Planos colegio de Arquitectos',           NULL,         744562.00, 1450.0, 'manual', '2025-12-10'),
  (v_proj3_id, v_marcos3, 'compra',  'Planos Caja Ing y Arq',                   NULL,        2574405.00, 1450.0, 'manual', '2025-12-11'),
  (v_proj3_id, v_marcos3, 'compra',  'Estudio de Suelo y Calculo estructura',   NULL,         800000.00, 1500.0, 'manual', '2025-05-01'),
  (v_proj3_id, v_marcos3, 'compra',  'Agua Cordobesas Conexion',                NULL,         820000.00, 1500.0, 'manual', '2026-06-01'),
  (v_proj3_id, v_marcos3, 'compra',  'Pilar de Luz Premoldeado Celotti',        NULL,         320000.00, 1500.0, 'manual', '2026-01-19'),
  (v_proj3_id, v_marcos3, 'compra',  'Materiales Luz de Obra',                  NULL,         116000.00, 1500.0, 'manual', '2026-01-20'),
  (v_proj3_id, v_marcos3, 'compra',  'Instalacion Luz de Obra',        'Miguel Cabrera', 150000.00, 1500.0, 'manual', '2026-01-21'),
  (v_proj3_id, v_marcos3, 'compra',  'tejido 80% cerco',                       'Meli',      150000.00, 1500.0, 'manual', '2026-02-18'),
  (v_proj3_id, v_marcos3, 'compra',  'palos cerco',                            'La veta',    85000.00, 1500.0, 'manual', '2026-02-18'),
  (v_proj3_id, v_marcos3, 'compra',  'flete palos cerco',                       NULL,          30000.00, 1500.0, 'manual', '2026-02-18'),
  (v_proj3_id, v_marcos3, 'compra',  'pala vizcachera',                        'Meli',        80000.00, 1500.0, 'manual', '2026-02-18'),
  (v_proj3_id, v_marcos3, 'compra',  'Blindbox contenedor y bq',                NULL,         340000.00, 1400.0, 'manual', '2026-03-20'),
  (v_proj3_id, v_marcos3, 'pago_mo', 'Sergio - 2 dias pozos y armado',  'Sergio',     750000.00, 1400.0, 'manual', '2026-03-20'),
  (v_proj3_id, v_marcos3, 'compra',  'Hierro 12 - 6 barras',           'Merlino',    117000.00, 1400.0, 'manual', '2026-03-23'),
  (v_proj3_id, v_marcos3, 'compra',  'Hierro 10 - 8 barras',           'Merlino',    107000.00, 1400.0, 'manual', '2026-03-23'),
  (v_proj3_id, v_marcos3, 'compra',  'Hierro 8 - 60 barras',           'Merlino',    524000.00, 1400.0, 'manual', '2026-03-23'),
  (v_proj3_id, v_marcos3, 'compra',  'Hierro 6 - 20 barras',           'Merlino',    100000.00, 1400.0, 'manual', '2026-03-23'),
  (v_proj3_id, v_marcos3, 'compra',  'Hierro 4 - 18 barras',           'Merlino',     41000.00, 1400.0, 'manual', '2026-03-23'),
  (v_proj3_id, v_marcos3, 'compra',  'Cemento Holcim 25kg - 40u',      'Merlino',    243000.00, 1400.0, 'manual', '2026-03-23'),
  (v_proj3_id, v_marcos3, 'compra',  'alambre n17 5kg',                'Merlino',     23000.00, 1400.0, 'manual', '2026-03-23'),
  (v_proj3_id, v_marcos3, 'compra',  'alambre n9 10kg',                'Merlino',     42100.00, 1400.0, 'manual', '2026-03-23'),
  (v_proj3_id, v_marcos3, 'compra',  'disco de corte 6',               'Merlino',     11500.00, 1400.0, 'manual', '2026-03-23'),
  (v_proj3_id, v_marcos3, 'compra',  'flete merlino',                  'Merlino',     30000.00, 1400.0, 'manual', '2026-03-23'),
  (v_proj3_id, v_marcos3, 'compra',  'Merlino Hierro y Nylon',         'Merlino',    450000.00, 1400.0, 'manual', '2026-03-27'),
  (v_proj3_id, v_marcos3, 'pago_mo', 'Sergio - 4 dias trabajados',     'Sergio',    1500000.00, 1400.0, 'manual', '2026-03-27'),
  (v_proj3_id, v_marcos3, 'compra',  'seguro sancor',                   NULL,          96254.00, 1400.0, 'manual', '2026-03-31');

END $$;
