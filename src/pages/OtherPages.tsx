import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'
import BottomNav from '../components/BottomNav'

const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']

function fmt(n) {
  if (!n || n === 0) return '$0'
  if (n >= 1_000_000) return `$${(n/1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `$${Math.round(n/1_000).toLocaleString('es-AR')}K`
  return `$${Math.round(n).toLocaleString('es-AR')}`
}
function fmtUsd(n) { return `USD ${Math.round(n||0).toLocaleString('es-AR')}` }

function GastoRow({ g, onClick }) {
  const isMO = g.tipo === 'pago_mo'
  return (
    <div className="tx-row" onClick={onClick}>
      <div className="tx-icon" style={{ background: isMO ? '#FCEBEB' : '#EAF3DE' }}>
        {isMO ? (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 2L3 5.5V14h10V5.5L8 2z" stroke="#A32D2D" strokeWidth="1.5" strokeLinejoin="round"/>
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="2" y="4" width="12" height="8" rx="2" stroke="#3B6D11" strokeWidth="1.5"/>
            <path d="M5 4V3a3 3 0 016 0v1" stroke="#3B6D11" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        )}
      </div>
      <div className="tx-body">
        <div className="tx-name">{g.descripcion}</div>
        <div className="tx-meta">
          {g.fecha}
          {g.personas?.nombre ? ` · ${g.personas.nombre}` : ''}
          {g.proveedor ? ` · ${g.proveedor}` : ''}
          {g.tags?.length > 0 ? ` · ${g.tags[0]}` : ''}
          {g.factura_url ? ' ·  📎' : ''}
        </div>
      </div>
      <div className="tx-amt">
        <div className={`tx-ars${isMO ? ' mo' : ''}`}>${g.monto_ars?.toLocaleString('es-AR')}</div>
        <div className="tx-usd">{g.monto_usd ? `USD ${Math.round(g.monto_usd).toLocaleString('es-AR')}` : ''}</div>
      </div>
    </div>
  )
}

function MesFilter({ value, onChange }) {
  const now = new Date()
  const meses = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    return { idx: d.getMonth(), label: MESES[d.getMonth()] }
  })
  return (
    <div style={{ background:'var(--bg-card)', borderBottom:'0.5px solid var(--divider)' }}>
      <div className="pill-row" style={{ padding:'8px 16px', gap:6 }}>
        <div className={`month-chip ${value === null ? 'active' : 'inactive'}`} onClick={() => onChange(null)}>Todo</div>
        {meses.map(m => (
          <div key={m.idx} className={`month-chip ${value === m.idx ? 'active' : 'inactive'}`}
            onClick={() => onChange(value === m.idx ? null : m.idx)}>{m.label}</div>
        ))}
      </div>
    </div>
  )
}

// ── Compras Page ──────────────────────────────────────────────
export function ComprasPage() {
  const { proyectoActivo } = useApp()
  const navigate = useNavigate()
  const [gastos, setGastos] = useState<any[]>([])
  const [tags, setTags] = useState<any[]>([])
  const [personas, setPersonas] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [tagFilter, setTagFilter] = useState<any>(null)
  const [personaFilter, setPersonaFilter] = useState<any>(null)
  const [mesFilter, setMesFilter] = useState<any>(null)
  const [search, setSearch] = useState('')
  const now = new Date()

  const load = useCallback(async () => {
    if (!proyectoActivo) return
    setLoading(true)
    let q = supabase.from('gastos').select('*, personas(nombre)')
      .eq('proyecto_id', proyectoActivo.id)
      .eq('tipo', 'compra')
      .order('fecha', { ascending: false })
    if (tagFilter) q = q.contains('tags', [tagFilter])
    if (personaFilter) q = q.eq('persona_id', personaFilter)
    if (mesFilter !== null) {
      const m = String(mesFilter + 1).padStart(2, '0')
      q = q.gte('fecha', `${now.getFullYear()}-${m}-01`).lte('fecha', `${now.getFullYear()}-${m}-31`)
    }
    const { data } = await q.limit(500)
    setGastos(data || [])
    setLoading(false)
  }, [proyectoActivo, tagFilter, personaFilter, mesFilter])

  useEffect(() => {
    if (!proyectoActivo) return
    supabase.from('tags').select('*').eq('proyecto_id', proyectoActivo.id).then(({ data }) => setTags(data || []))
    supabase.from('personas').select('*').eq('proyecto_id', proyectoActivo.id).then(({ data }) => setPersonas(data || []))
  }, [proyectoActivo])

  useEffect(() => { load() }, [load])

  const filtered = search
    ? gastos.filter(g => g.descripcion?.toLowerCase().includes(search.toLowerCase()) || g.proveedor?.toLowerCase().includes(search.toLowerCase()))
    : gastos
  const totalArs = filtered.reduce((a, g) => a + (g.monto_ars || 0), 0)
  const totalUsd = filtered.reduce((a, g) => a + (g.monto_usd || 0), 0)

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ width:48 }}/>
        <span className="header-title">Compras</span>
        <span style={{ fontSize:14, color:'var(--orange)', cursor:'pointer', fontWeight:500 }} onClick={() => navigate('/nuevo')}>+ Nueva</span>
      </div>

      <div style={{ padding:'10px 16px 6px', background:'var(--bg-card)', borderBottom:'0.5px solid var(--divider)' }}>
        <div style={{ background:'var(--bg-section)', borderRadius:10, padding:'8px 12px', display:'flex', alignItems:'center', gap:8 }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="6" cy="6" r="4.5" stroke="var(--text-muted)" strokeWidth="1.3"/>
            <path d="M9.5 9.5l2.5 2.5" stroke="var(--text-muted)" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
          <input style={{ flex:1, background:'transparent', border:'none', outline:'none', fontSize:15, color:'var(--text)', fontFamily:'inherit' }}
            placeholder="Buscar descripción o proveedor…" value={search} onChange={e => setSearch(e.target.value)}/>
          {search && <span style={{ color:'var(--text-muted)', cursor:'pointer', fontSize:16 }} onClick={() => setSearch('')}>×</span>}
        </div>
      </div>

      <MesFilter value={mesFilter} onChange={setMesFilter} />

      {tags.length > 0 && (
        <div style={{ background:'var(--bg-card)', borderBottom:'0.5px solid var(--divider)' }}>
          <div className="pill-row" style={{ padding:'6px 16px 8px', gap:6 }}>
            <div className={`month-chip ${!tagFilter ? 'active' : 'inactive'}`} onClick={() => setTagFilter(null)}>Todos</div>
            {tags.map(t => (
              <div key={t.id} className={`month-chip ${tagFilter===t.nombre ? 'active':'inactive'}`}
                onClick={() => setTagFilter(tagFilter===t.nombre ? null : t.nombre)}>{t.nombre}</div>
            ))}
          </div>
        </div>
      )}

      {personas.length > 1 && (
        <div style={{ background:'var(--bg-card)', borderBottom:'0.5px solid var(--divider)' }}>
          <div className="pill-row" style={{ padding:'6px 16px 8px', gap:6 }}>
            <div className={`month-chip ${!personaFilter ? 'active':'inactive'}`} onClick={() => setPersonaFilter(null)}>Todos</div>
            {personas.map(p => (
              <div key={p.id} className={`month-chip ${personaFilter===p.id ? 'active':'inactive'}`}
                onClick={() => setPersonaFilter(personaFilter===p.id ? null : p.id)}>{p.nombre}</div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display:'flex', gap:8, padding:'10px 16px 6px' }}>
        <div style={{ flex:1, background:'var(--bg-card)', borderRadius:10, padding:'10px 12px', border:'0.5px solid var(--border)' }}>
          <div style={{ fontSize:11, color:'var(--text-muted)' }}>{filtered.length} registros</div>
          <div style={{ fontSize:16, fontWeight:500, color:'var(--text)', marginTop:2 }}>{fmt(totalArs)}</div>
        </div>
        <div style={{ flex:1, background:'var(--bg-card)', borderRadius:10, padding:'10px 12px', border:'0.5px solid var(--border)' }}>
          <div style={{ fontSize:11, color:'var(--text-muted)' }}>en USD</div>
          <div style={{ fontSize:16, fontWeight:500, color:'var(--text)', marginTop:2 }}>{fmtUsd(totalUsd)}</div>
        </div>
      </div>

      <div style={{ margin:'0 16px' }}>
        <div className="card">
          {loading && <div className="empty-state" style={{ padding:32 }}><div className="spinner"/></div>}
          {!loading && filtered.length === 0 && <div className="empty-state" style={{ padding:32 }}><div className="empty-sub">Sin compras con estos filtros</div></div>}
          {filtered.map(g => <GastoRow key={g.id} g={g} onClick={() => navigate(`/gasto/${g.id}`)} />)}
        </div>
      </div>
      <BottomNav />
    </div>
  )
}

// ── Pagos MO Page ─────────────────────────────────────────────
export function PagosMOPage() {
  const { proyectoActivo } = useApp()
  const navigate = useNavigate()
  const [pagos, setPagos] = useState<any[]>([])
  const [contratistas, setContratistas] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [personaFilter, setPersonaFilter] = useState<any>(null)
  const [mesFilter, setMesFilter] = useState<any>(null)
  const now = new Date()

  const load = useCallback(async () => {
    if (!proyectoActivo) return
    setLoading(true)
    let q = supabase.from('gastos').select('*, personas(nombre)')
      .eq('proyecto_id', proyectoActivo.id)
      .eq('tipo', 'pago_mo')
      .order('fecha', { ascending: false })
    if (personaFilter) q = q.eq('persona_id', personaFilter)
    if (mesFilter !== null) {
      const m = String(mesFilter + 1).padStart(2, '0')
      q = q.gte('fecha', `${now.getFullYear()}-${m}-01`).lte('fecha', `${now.getFullYear()}-${m}-31`)
    }
    const { data } = await q.limit(500)
    setPagos(data || [])
    setLoading(false)
  }, [proyectoActivo, personaFilter, mesFilter])

  useEffect(() => {
    if (!proyectoActivo) return
    supabase.from('personas').select('*').eq('proyecto_id', proyectoActivo.id)
      .then(({ data }) => setContratistas(data || []))
  }, [proyectoActivo])

  useEffect(() => { load() }, [load])

  const totalUsd = pagos.reduce((a, g) => a + (g.monto_usd || 0), 0)
  const totalArs = pagos.reduce((a, g) => a + (g.monto_ars || 0), 0)

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ width:48 }}/>
        <span className="header-title">Pagos MO</span>
        <span style={{ fontSize:14, color:'var(--orange)', cursor:'pointer', fontWeight:500 }} onClick={() => navigate('/nuevo')}>+ Nuevo</span>
      </div>

      <div className="mo-card" style={{ margin:'12px 16px 4px' }}>
        <div className="mo-header"><span className="mo-badge">Acumulado albañil / contratista</span></div>
        <div className="mo-grid">
          <div className="mo-item"><div className="mo-item-label">Total ARS</div><div className="mo-item-val">{fmt(totalArs)}</div></div>
          <div className="mo-item"><div className="mo-item-label">Total USD</div><div className="mo-item-val">{fmtUsd(totalUsd)}</div></div>
        </div>
      </div>

      <MesFilter value={mesFilter} onChange={setMesFilter} />

      {contratistas.length > 0 && (
        <div style={{ background:'var(--bg-card)', borderBottom:'0.5px solid var(--divider)' }}>
          <div className="pill-row" style={{ padding:'6px 16px 8px', gap:6 }}>
            <div className={`month-chip ${!personaFilter ? 'active':'inactive'}`} onClick={() => setPersonaFilter(null)}>Todos</div>
            {contratistas.map(p => (
              <div key={p.id} className={`month-chip ${personaFilter===p.id ? 'active':'inactive'}`}
                onClick={() => setPersonaFilter(personaFilter===p.id ? null : p.id)}>{p.nombre}</div>
            ))}
          </div>
        </div>
      )}

      <div style={{ margin:'8px 16px' }}>
        <div className="card">
          {loading && <div className="empty-state" style={{ padding:32 }}><div className="spinner"/></div>}
          {!loading && pagos.length === 0 && <div className="empty-state" style={{ padding:32 }}><div className="empty-sub">Sin pagos MO en este período</div></div>}
          {pagos.map(g => <GastoRow key={g.id} g={g} onClick={() => navigate(`/gasto/${g.id}`)} />)}
        </div>
      </div>
      <BottomNav />
    </div>
  )
}

// ── Stats placeholder ─────────────────────────────────────────
export function StatsPage() {
  const navigate = useNavigate()
  return (
    <div className="page">
      <div className="page-header">
        <div style={{ width:48 }}/>
        <span className="header-title">Estadísticas</span>
        <div style={{ width:48 }}/>
      </div>
      <div className="empty-state" style={{ marginTop:48 }}>
        <div style={{ fontSize:44 }}>📊</div>
        <div className="empty-title">Estadísticas</div>
        <div className="empty-sub">Sprint 4 — Recharts + PDF + WhatsApp</div>
        <button className="submit-btn compra" style={{ width:200, marginTop:20, fontSize:15 }} onClick={() => navigate('/')}>
          Volver al inicio
        </button>
      </div>
      <BottomNav />
    </div>
  )
}
