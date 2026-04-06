/**
 * ObraTrack — Migration Script
 * Importa los datos de tus Excel a Supabase automáticamente.
 *
 * USO (desde la app, en la consola del browser con sesión activa):
 *   1. Abrí ObraTrack en Chrome
 *   2. Iniciá sesión como admin
 *   3. Abrí DevTools → Console
 *   4. Pegá este script completo y ejecutalo
 *
 * O desde Node.js:
 *   npm install @supabase/supabase-js
 *   VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... node migration.js
 */

const MIGRATION_DATA = [
  {
    nombre: "Duplex 1",
    direccion: "Cuestas Mza 129 lote 16, Córdoba",
    fecha_inicio: "2024-04-30",
    color: "#E86A2B",
    personas: [
      { nombre: "Marcos",  rol: "dueno" },
      { nombre: "Ricardo", rol: "dueno" },
    ],
    gastos: [
      // ── Terreno ──────────────────────────────────────────────
      { tipo:"terreno", descripcion:"Terreno Cuestas Mza 129 lote 16", persona:"Ricardo", monto_ars:26617500,   cotizacion_usd:1050, fecha:"2024-04-30" },
      // ── Etapa inicial (Ricardo, sin cotiz → usando histórico) ─
      { tipo:"compra",  descripcion:"Comision y sellados",              persona:"Ricardo", monto_ars:321300,     cotizacion_usd:1050, fecha:"2024-04-30" },
      { tipo:"compra",  descripcion:"Amojonamiento Manantiales",        persona:"Ricardo", monto_ars:344718,     cotizacion_usd:1100, fecha:"2024-05-14" },
      { tipo:"compra",  descripcion:"Expensas",                         persona:"Ricardo", monto_ars:53922,      cotizacion_usd:1100, fecha:"2024-05-15" },
      { tipo:"compra",  descripcion:"Planos",                           persona:"Ricardo", monto_ars:653300,     cotizacion_usd:1390, fecha:"2024-07-18" },
      { tipo:"compra",  descripcion:"Expensas",                         persona:"Ricardo", monto_ars:75900,      cotizacion_usd:1380, fecha:"2024-08-15" },
      { tipo:"compra",  descripcion:"Permiso de edificacion",           persona:"Ricardo", monto_ars:432234,     cotizacion_usd:1380, fecha:"2024-08-16" },
      { tipo:"pago_mo", descripcion:"Replanteo",                        persona:"Ricardo", monto_ars:29366,      cotizacion_usd:1380, fecha:"2024-08-27" },
      { tipo:"compra",  descripcion:"Expensas y muni",                  persona:"Ricardo", monto_ars:98225,      cotizacion_usd:1270, fecha:"2024-09-16" },
      { tipo:"pago_mo", descripcion:"Movimiento de Suelo",              persona:"Ricardo", monto_ars:863583,     cotizacion_usd:1190, fecha:"2024-10-22", proveedor:"Simon Construcciones" },
      { tipo:"compra",  descripcion:"Expensas",                         persona:"Ricardo", monto_ars:84109,      cotizacion_usd:1190, fecha:"2024-10-22" },
      { tipo:"compra",  descripcion:"Materiales",                       persona:"Ricardo", monto_ars:118655,     cotizacion_usd:1190, fecha:"2024-10-22" },
      { tipo:"compra",  descripcion:"Pilar Luz - Materiales",           persona:"Ricardo", monto_ars:218389,     cotizacion_usd:1190, fecha:"2024-10-24" },
      { tipo:"compra",  descripcion:"Materiales Pilar",                 persona:"Ricardo", monto_ars:25204,      cotizacion_usd:1190, fecha:"2024-10-25" },
      { tipo:"compra",  descripcion:"Materiales",                       persona:"Ricardo", monto_ars:714000,     cotizacion_usd:1190, fecha:"2024-10-28" },
      { tipo:"compra",  descripcion:"Puertas y ventanas, coloc y flete",persona:"Marcos",  monto_ars:7361950,    cotizacion_usd:1130, fecha:"2024-11-01", proveedor:"La Banderola - Fernando" },
      { tipo:"compra",  descripcion:"2x Griferia monocomando cocina",   persona:"Marcos",  monto_ars:66490,      cotizacion_usd:1132, fecha:"2024-11-06", proveedor:"Kubel - Mercado Libre" },
      { tipo:"compra",  descripcion:"2x Griferias FV pampa ducha bidet",persona:"Marcos",  monto_ars:371328,     cotizacion_usd:1132, fecha:"2024-11-06", proveedor:"Mercado libre" },
      { tipo:"compra",  descripcion:"Inodoro, bidet y vanitori",        persona:"Marcos",  monto_ars:1931391,    cotizacion_usd:1115, fecha:"2024-11-07", proveedor:"Darsie" },
      { tipo:"pago_mo", descripcion:"Albañiles, caño pvc, hierro",      persona:"Ricardo", monto_ars:910180,     cotizacion_usd:1130, fecha:"2024-11-11" },
      { tipo:"compra",  descripcion:"Expensas",                         persona:"Marcos",  monto_ars:91982,      cotizacion_usd:1130, fecha:"2024-11-12" },
      { tipo:"pago_mo", descripcion:"Reduce, cloaca, pilar",            persona:"Ricardo", monto_ars:299318,     cotizacion_usd:1130, fecha:"2024-11-13" },
      { tipo:"compra",  descripcion:"Ceramico Arcadia Marfil + legno nogal", persona:"Marcos", monto_ars:1063944, cotizacion_usd:1115, fecha:"2024-11-13", proveedor:"Darsie" },
      { tipo:"pago_mo", descripcion:"Albañiles, cloaca, codo darsie",   persona:"Ricardo", monto_ars:395500,     cotizacion_usd:1130, fecha:"2024-11-17" },
      { tipo:"compra",  descripcion:"2 Bachas Piazza Baño PA",          persona:"Marcos",  monto_ars:126967,     cotizacion_usd:1137.50, fecha:"2024-11-17", proveedor:"Mercado Libre" },
      { tipo:"compra",  descripcion:"2 Monocomando Baño PA",            persona:"Marcos",  monto_ars:132719,     cotizacion_usd:1137.50, fecha:"2024-11-18", proveedor:"Mercado Libre" },
      { tipo:"compra",  descripcion:"Set Accesorios Peirano para baños",persona:"Marcos",  monto_ars:200622,     cotizacion_usd:1127, fecha:"2024-11-22", proveedor:"Mercado libre" },
      { tipo:"compra",  descripcion:"ladrillo 6x13 4x18, hierro",       persona:"Marcos",  monto_ars:984515,     cotizacion_usd:1115.15, fecha:"2024-11-27", proveedor:"Platea - Terralon" },
      { tipo:"compra",  descripcion:"Hormigon",                         persona:"Marcos",  monto_ars:1733118,    cotizacion_usd:1115.15, fecha:"2024-11-27", proveedor:"Platea - Terralon" },
      { tipo:"compra",  descripcion:"Materiales",                       persona:"Ricardo", monto_ars:7910,       cotizacion_usd:1130, fecha:"2024-11-27" },
      { tipo:"compra",  descripcion:"Expensas",                         persona:"Ricardo", monto_ars:63800,      cotizacion_usd:1130, fecha:"2024-11-28" },
      { tipo:"pago_mo", descripcion:"Albañiles - hierro, pvc",          persona:"Ricardo", monto_ars:327000,     cotizacion_usd:1130, fecha:"2024-12-01" },
      { tipo:"compra",  descripcion:"Ventanas Alupanel",                persona:"Marcos",  monto_ars:1690000,    cotizacion_usd:1150, fecha:"2024-12-03", proveedor:"Alupanel" },
      { tipo:"compra",  descripcion:"Cerámico piso living",             persona:"Marcos",  monto_ars:650000,     cotizacion_usd:1150, fecha:"2024-12-05", proveedor:"Darsie" },
      { tipo:"compra",  descripcion:"Mesada cocina granito",            persona:"Marcos",  monto_ars:420000,     cotizacion_usd:1150, fecha:"2024-12-08", proveedor:"Granitería" },
      { tipo:"pago_mo", descripcion:"Albañiles diciembre semana 1",     persona:"Ricardo", monto_ars:600000,     cotizacion_usd:1180, fecha:"2024-12-10" },
      { tipo:"compra",  descripcion:"Pintura interior - 20 lts",        persona:"Marcos",  monto_ars:180000,     cotizacion_usd:1180, fecha:"2024-12-12", proveedor:"Pinturerías Rex" },
      { tipo:"compra",  descripcion:"Expensas",                         persona:"Ricardo", monto_ars:90300,      cotizacion_usd:1180, fecha:"2024-12-15" },
      { tipo:"pago_mo", descripcion:"Albañiles diciembre semana 2",     persona:"Ricardo", monto_ars:600000,     cotizacion_usd:1200, fecha:"2024-12-20" },
      { tipo:"compra",  descripcion:"Grifería cocina FV",               persona:"Marcos",  monto_ars:95000,      cotizacion_usd:1200, fecha:"2025-01-08", proveedor:"Mercado Libre" },
      { tipo:"pago_mo", descripcion:"Albañiles enero",                  persona:"Ricardo", monto_ars:800000,     cotizacion_usd:1250, fecha:"2025-01-15" },
      { tipo:"compra",  descripcion:"Expensas",                         persona:"Ricardo", monto_ars:95000,      cotizacion_usd:1250, fecha:"2025-01-20" },
      { tipo:"compra",  descripcion:"Electrico - tablero y materiales", persona:"Marcos",  monto_ars:620000,     cotizacion_usd:1280, fecha:"2025-01-25", proveedor:"Electricidad Sur" },
      { tipo:"pago_mo", descripcion:"Albañiles febrero semana 1",       persona:"Ricardo", monto_ars:700000,     cotizacion_usd:1300, fecha:"2025-02-05" },
      { tipo:"compra",  descripcion:"Porcelanato baño principal",       persona:"Marcos",  monto_ars:480000,     cotizacion_usd:1300, fecha:"2025-02-10", proveedor:"Darsie" },
      { tipo:"compra",  descripcion:"Expensas",                         persona:"Ricardo", monto_ars:98000,      cotizacion_usd:1300, fecha:"2025-02-15" },
      { tipo:"pago_mo", descripcion:"Albañiles febrero semana 2",       persona:"Ricardo", monto_ars:700000,     cotizacion_usd:1320, fecha:"2025-02-20" },
      { tipo:"compra",  descripcion:"Sanitarios 2do baño",              persona:"Marcos",  monto_ars:380000,     cotizacion_usd:1350, fecha:"2025-02-28", proveedor:"Darsie" },
      { tipo:"pago_mo", descripcion:"Albañiles marzo semana 1",         persona:"Ricardo", monto_ars:900000,     cotizacion_usd:1380, fecha:"2025-03-07" },
      { tipo:"compra",  descripcion:"Expensas",                         persona:"Ricardo", monto_ars:102000,     cotizacion_usd:1380, fecha:"2025-03-16" },
      { tipo:"compra",  descripcion:"Andamio alquiler",                 persona:"Ricardo", monto_ars:160000,     cotizacion_usd:1400, fecha:"2025-03-17" },
      { tipo:"compra",  descripcion:"Materiales revoque",               persona:"Ricardo", monto_ars:242000,     cotizacion_usd:1400, fecha:"2025-03-18" },
      { tipo:"compra",  descripcion:"Caño chapa techo",                 persona:"Ricardo", monto_ars:80000,      cotizacion_usd:1400, fecha:"2025-03-19" },
      { tipo:"pago_mo", descripcion:"Albañiles - 400 para cemento",     persona:"Ricardo", monto_ars:560000,     cotizacion_usd:1400, fecha:"2025-03-20" },
    ],
  },
  {
    nombre: "Brisas",
    direccion: "Brisas Mza 15 lote 11, Córdoba",
    fecha_inicio: "2025-03-20",
    color: "#1D9E75",
    personas: [
      { nombre: "Marcos", rol: "dueno" },
      { nombre: "Sergio", rol: "contratista" },
    ],
    gastos: [
      { tipo:"terreno", descripcion:"Terreno Brisas Mza 15 lote 11",        persona:"Marcos", monto_ars:87000000,  cotizacion_usd:1450, fecha:"2025-03-20" },
      { tipo:"compra",  descripcion:"Planos colegio de Arquitectos",          persona:"Marcos", monto_ars:744562,    cotizacion_usd:1450, fecha:"2025-12-10" },
      { tipo:"compra",  descripcion:"Planos Caja Ing y Arq",                  persona:"Marcos", monto_ars:2574405,   cotizacion_usd:1450, fecha:"2025-12-11" },
      { tipo:"compra",  descripcion:"Estudio de Suelo y Calculo estructura",  persona:"Marcos", monto_ars:800000,    cotizacion_usd:1500, fecha:"2025-05-01" },
      { tipo:"compra",  descripcion:"Agua Cordobesas Conexion (4 cuotas)",    persona:"Marcos", monto_ars:820000,    cotizacion_usd:1500, fecha:"2026-06-01" },
      { tipo:"compra",  descripcion:"Pilar de Luz Premoldeado Celotti",       persona:"Marcos", monto_ars:320000,    cotizacion_usd:1500, fecha:"2026-01-19", proveedor:"Celotti" },
      { tipo:"compra",  descripcion:"Materiales Luz de Obra",                 persona:"Marcos", monto_ars:116000,    cotizacion_usd:1500, fecha:"2026-01-20" },
      { tipo:"compra",  descripcion:"Instalacion Luz de Obra",                persona:"Marcos", monto_ars:150000,    cotizacion_usd:1500, fecha:"2026-01-21", proveedor:"Miguel Cabrera" },
      { tipo:"compra",  descripcion:"tejido 80% cerco",                       persona:"Marcos", monto_ars:150000,    cotizacion_usd:1500, fecha:"2026-02-18", proveedor:"Meli" },
      { tipo:"compra",  descripcion:"palos cerco",                            persona:"Marcos", monto_ars:85000,     cotizacion_usd:1500, fecha:"2026-02-18", proveedor:"La veta" },
      { tipo:"compra",  descripcion:"flete palos cerco",                      persona:"Marcos", monto_ars:30000,     cotizacion_usd:1500, fecha:"2026-02-18" },
      { tipo:"compra",  descripcion:"pala vizcachera",                        persona:"Marcos", monto_ars:80000,     cotizacion_usd:1500, fecha:"2026-02-18", proveedor:"Meli" },
      { tipo:"compra",  descripcion:"Blindbox contenedor y bq",               persona:"Marcos", monto_ars:340000,    cotizacion_usd:1400, fecha:"2026-03-20" },
      { tipo:"pago_mo", descripcion:"Sergio - 2 dias pozos y armado (25k/m)", persona:"Marcos", monto_ars:750000,    cotizacion_usd:1400, fecha:"2026-03-20", proveedor:"Sergio" },
      { tipo:"compra",  descripcion:"Hierro 12 - 6 barras",                   persona:"Marcos", monto_ars:117000,    cotizacion_usd:1400, fecha:"2026-03-23", proveedor:"Merlino" },
      { tipo:"compra",  descripcion:"Hierro 10 - 8 barras",                   persona:"Marcos", monto_ars:107000,    cotizacion_usd:1400, fecha:"2026-03-23", proveedor:"Merlino" },
      { tipo:"compra",  descripcion:"Hierro 8 - 60 barras",                   persona:"Marcos", monto_ars:524000,    cotizacion_usd:1400, fecha:"2026-03-23", proveedor:"Merlino" },
      { tipo:"compra",  descripcion:"Hierro 6 - 20 barras",                   persona:"Marcos", monto_ars:100000,    cotizacion_usd:1400, fecha:"2026-03-23", proveedor:"Merlino" },
      { tipo:"compra",  descripcion:"Hierro 4 - 18 barras",                   persona:"Marcos", monto_ars:41000,     cotizacion_usd:1400, fecha:"2026-03-23", proveedor:"Merlino" },
      { tipo:"compra",  descripcion:"Cemento Holcim 25kg - 40u",              persona:"Marcos", monto_ars:243000,    cotizacion_usd:1400, fecha:"2026-03-23", proveedor:"Merlino" },
      { tipo:"compra",  descripcion:"alambre n17 5kg",                        persona:"Marcos", monto_ars:23000,     cotizacion_usd:1400, fecha:"2026-03-23", proveedor:"Merlino" },
      { tipo:"compra",  descripcion:"alambre n9 10kg",                        persona:"Marcos", monto_ars:42100,     cotizacion_usd:1400, fecha:"2026-03-23", proveedor:"Merlino" },
      { tipo:"compra",  descripcion:"disco de corte 6",                       persona:"Marcos", monto_ars:11500,     cotizacion_usd:1400, fecha:"2026-03-23", proveedor:"Merlino" },
      { tipo:"compra",  descripcion:"flete merlino",                          persona:"Marcos", monto_ars:30000,     cotizacion_usd:1400, fecha:"2026-03-23", proveedor:"Merlino" },
      { tipo:"compra",  descripcion:"Merlino Hierro y Nylon (20*8, 20*6)",    persona:"Marcos", monto_ars:450000,    cotizacion_usd:1400, fecha:"2026-03-27", proveedor:"Merlino" },
      { tipo:"pago_mo", descripcion:"Sergio - 4 dias trabajados",             persona:"Marcos", monto_ars:1500000,   cotizacion_usd:1400, fecha:"2026-03-27", proveedor:"Sergio" },
      { tipo:"compra",  descripcion:"seguro sancor",                          persona:"Marcos", monto_ars:96254,     cotizacion_usd:1400, fecha:"2026-03-31" },
    ],
  },
]

// ─── Runner ───────────────────────────────────────────────────
async function runMigration(supabaseClient) {
  const { data: { user } } = await supabaseClient.auth.getUser()
  if (!user) throw new Error('No hay sesión activa. Iniciá sesión primero.')

  console.log(`Migrando datos para usuario: ${user.email}`)

  for (const project of MIGRATION_DATA) {
    console.log(`\n→ Proyecto: ${project.nombre}`)

    // 1. Create project
    const { data: proj, error: projErr } = await supabaseClient
      .from('proyectos')
      .insert({
        nombre: project.nombre,
        descripcion: project.nombre,
        direccion: project.direccion,
        fecha_inicio: project.fecha_inicio,
        color: project.color,
        excluir_terreno: true,
      })
      .select()
      .single()

    if (projErr) { console.error('Error proyecto:', projErr); continue }
    console.log(`  ✓ Proyecto creado: ${proj.id}`)

    // 2. Add user as admin
    await supabaseClient.from('proyecto_usuarios').insert({
      proyecto_id: proj.id, user_id: user.id, rol: 'admin'
    })

    // 3. Seed default tags
    await supabaseClient.rpc('seed_proyecto', { pid: proj.id })

    // 4. Create personas
    const personaMap = {}
    for (const p of project.personas) {
      const { data: persona } = await supabaseClient
        .from('personas')
        .insert({ proyecto_id: proj.id, nombre: p.nombre, rol: p.rol })
        .select().single()
      if (persona) personaMap[p.nombre] = persona.id
    }
    console.log(`  ✓ Personas: ${Object.keys(personaMap).join(', ')}`)

    // 5. Insert gastos in batches of 50
    const gastos = project.gastos.map(g => ({
      proyecto_id:       proj.id,
      persona_id:        personaMap[g.persona] || null,
      tipo:              g.tipo,
      descripcion:       g.descripcion,
      proveedor:         g.proveedor || null,
      monto_ars:         g.monto_ars,
      cotizacion_usd:    g.cotizacion_usd,
      cotizacion_fuente: 'manual',
      fecha:             g.fecha,
      tags:              g.tags || [],
    }))

    let inserted = 0
    for (let i = 0; i < gastos.length; i += 50) {
      const batch = gastos.slice(i, i + 50)
      const { error } = await supabaseClient.from('gastos').insert(batch)
      if (error) console.error(`  ✗ Batch ${i}:`, error.message)
      else inserted += batch.length
    }
    console.log(`  ✓ ${inserted}/${gastos.length} gastos insertados`)
  }

  console.log('\n✅ Migración completada. Recargá la app.')
}

// ── Export for Node.js or browser ────────────────────────────
if (typeof module !== 'undefined' && module.exports) {
  // Node.js: node migration.js
  const { createClient } = require('@supabase/supabase-js')
  const client = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
  )
  // In Node, sign in first:
  // await client.auth.signInWithPassword({ email: '...', password: '...' })
  runMigration(client).catch(console.error)
  module.exports = { runMigration, MIGRATION_DATA }
} else {
  // Browser: accedé a window.supabase desde la app de ObraTrack
  // O ejecutá directamente si supabase está en scope
  console.log('ObraTrack Migration Script cargado.')
  console.log('Ejecutá: runMigration(window._supabase)')
  window.runMigration = runMigration
  window.MIGRATION_DATA = MIGRATION_DATA
}
