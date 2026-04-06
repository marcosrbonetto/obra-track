import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'
import ProyectoSelector from '../components/ProyectoSelector'
import BottomNav from '../components/BottomNav'

const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']

function fmt(n: number) {
  if (!n) return '$0'
  if (n >= 1_000_000) return `$${(n/1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `$${Math.round(n/1_000).toLocaleString('es-AR')}K`
  return `$${Math.round(n).toLocaleString('es-AR')}`
}
function fmtUsd(n: number) { return `USD ${Math.round(n||0).toLocaleString('es-AR')}` }

export default function HomePage() {
  const { proyectoActivo, user, signOut, isAdmin } = useApp()
  const navigate = useNavigate()
  const [gastos, setGastos]   = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [mes, setMes]         = useState<number | null>(null)

  const loadGastos = useCallback(async () => {
    if (!proyectoActivo) return
    setLoading(true)
    const now = new Date()

    // Base query — always exclude 'terreno' if excluir_terreno is true
    let q = supabase
      .from('gastos')
      .select('*, personas(nombre)')
      .eq('proyecto_id', proyectoActivo.id)
      .order('fecha', { ascending: false })

    if (proyectoActivo.excluir_terreno) {
      q = q.neq('tipo', 'terreno')
    }

    if (mes !== null) {
      const y = now.getFullYear()
      const m = String(mes + 1).padStart(2, '0')
      q = q.gte('fecha', `${y}-${m}-01`).lte('fecha', `${y}-${m}-31`)
    }

    const { data } = await q.limit(200)
    setGastos(data || [])
    setLoading(false)
  }, [proyectoActivo, mes])

  useEffect(() => { loadGastos() }, [loadGastos])

  const compras  = gastos.filter(g => g.tipo === 'compra')
  const pagos    = gastos.filter(g => g.tipo === 'pago_mo')
  const totalUsd = gastos.reduce((a: number, g: any) => a + (g.monto_usd || 0), 0)
  const totalArs = gastos.reduce((a: number, g: any) => a + (g.monto_ars || 0), 0)
  const moUsd    = pagos.reduce((a: number, g: any) => a + (g.monto_usd || 0), 0)
  const moArs    = pagos.reduce((a: number, g: any) => a + (g.monto_ars || 0), 0)
  const recientes = gastos.slice(0, 8)

  const now = new Date()
  const mesesDisp = Array.from({ length: 5 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    return { idx: d.getMonth(), label: MESES[d.getMonth()] }
  })

  const initials = (email: string = '') => email.split('@')[0].slice(0, 2).toUpperCase()

  return (
    <div className="page">
      <header className="app-header">
        <div className="logo-wrap">
          <div className="logo-mark">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="2" width="5" height="5" rx="1" fill="white"/>
              <rect x="9" y="2" width="5" height="5" rx="1" fill="white" opacity=".6"/>
              <rect x="2" y="9" width="5" height="5" rx="1" fill="white" opacity=".6"/>
              <rect x="9" y="9" width="5" height="5" rx="1" fill="white" opacity=".3"/>
            </svg>
          </div>
          <span className="logo-text">ObraTrack</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {isAdmin && (
            <div style={{ cursor: 'pointer' }} onClick={() => navigate('/config')}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="2" stroke="#8E8E93" strokeWidth="1.5"/>
                <path d="M10 3v2M10 15v2M3 10h2M15 10h2M4.9 4.9l1.4 1.4M13.7 13.7l1.4 1.4M4.9 15.1l1.4-1.4M13.7 6.3l1.4-1.4" stroke="#8E8E93" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
          )}
          <div className="avatar-btn" onClick={signOut} title="Cerrar sesión">
            {initials(user?.email)}
          </div>
        </div>
      </header>

      <ProyectoSelector />

      {!proyectoActivo ? (
        <div className="empty-state">
          <div style={{ fontSize: 40 }}>🏗</div>
          <div className="empty-title">Sin obras activas</div>
          <div className="empty-sub">Creá tu primera obra para empezar.</div>
        </div>
      ) : (
        <>
          {/* Month filter */}
          <div className="month-chips">
            <div className="pill-row" style={{ padding: '8px 16px', gap: 6 }}>
              <div className={`month-chip ${mes === null ? 'active' : 'inactive'}`} onClick={() => setMes(null)}>Todo</div>
              {mesesDisp.map(m => (
                <div key={m.idx} className={`month-chip ${mes === m.idx ? 'active' : 'inactive'}`} onClick={() => setMes(m.idx)}>
                  {m.label}
                </div>
              ))}
            </div>
          </div>

          {/* Metric cards */}
          <div className="metrics-grid">
            {[
              { label: 'TOTAL USD', val: fmtUsd(totalUsd), sub: mes === null ? 'desde inicio' : MESES[mes] },
              { label: 'TOTAL ARS', val: fmt(totalArs), sub: `${gastos.length} movimientos` },
              { label: 'COMPRAS',   val: fmtUsd(compras.reduce((a: number, g: any) => a + (g.monto_usd||0), 0)), sub: `${compras.length} registros` },
              { label: 'PAGOS MO',  val: fmtUsd(moUsd), sub: `${pagos.length} pagos`, color: '#A32D2D' },
            ].map(m => (
              <div key={m.label} className="metric-card">
                <div className="metric-label">{m.label}</div>
                <div className="metric-val" style={{ color: (m as any).color || 'var(--text)', fontSize: 18 }}>{m.val}</div>
                <div className="metric-sub">{m.sub}</div>
              </div>
            ))}
          </div>

          {/* MO highlight */}
          {pagos.length > 0 && (
            <div className="mo-card">
              <div className="mo-header"><span className="mo-badge">Pagos albañil / contratista</span></div>
              <div className="mo-grid">
                <div className="mo-item"><div className="mo-item-label">Acumulado ARS</div><div className="mo-item-val">{fmt(moArs)}</div></div>
                <div className="mo-item"><div className="mo-item-label">Acumulado USD</div><div className="mo-item-val">{fmtUsd(moUsd)}</div></div>
              </div>
            </div>
          )}

          {/* Recent transactions */}
          <div className="section-group">
            <div className="section-label">Últimos movimientos</div>
            <div className="card">
              {loading && <div className="empty-state" style={{ padding: 24 }}><div className="spinner" /></div>}
              {!loading && recientes.length === 0 && <div className="empty-state" style={{ padding: 24 }}><div className="empty-sub">Sin movimientos{mes !== null ? ` en ${MESES[mes]}` : ''}</div></div>}
              {recientes.map((g: any) => (
                <div key={g.id} className="tx-row" onClick={() => navigate(`/gasto/${g.id}`)}>
                  <div className="tx-icon" style={{ background: g.tipo === 'pago_mo' ? '#FCEBEB' : '#EAF3DE' }}>
                    {g.tipo === 'pago_mo'
                      ? <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2L3 5.5V14h10V5.5L8 2z" stroke="#A32D2D" strokeWidth="1.5" strokeLinejoin="round"/></svg>
                      : <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="4" width="12" height="8" rx="2" stroke="#3B6D11" strokeWidth="1.5"/><path d="M5 4V3a3 3 0 016 0v1" stroke="#3B6D11" strokeWidth="1.5" strokeLinecap="round"/></svg>
                    }
                  </div>
                  <div className="tx-body">
                    <div className="tx-name">{g.descripcion}</div>
                    <div className="tx-meta">{g.fecha} · {g.personas?.nombre || '—'}{g.tags?.length > 0 ? ` · ${g.tags[0]}` : ''}</div>
                  </div>
                  <div className="tx-amt">
                    <div className={`tx-ars${g.tipo === 'pago_mo' ? ' mo' : ''}`}>${g.monto_ars?.toLocaleString('es-AR')}</div>
                    <div className="tx-usd">{g.monto_usd ? `USD ${Math.round(g.monto_usd).toLocaleString('es-AR')}` : ''}</div>
                  </div>
                </div>
              ))}
              {gastos.length > 8 && (
                <div className="tx-row" style={{ justifyContent: 'center', color: 'var(--orange)', fontSize: 14, fontWeight: 500 }} onClick={() => navigate('/compras')}>
                  Ver todos →
                </div>
              )}
            </div>
          </div>
        </>
      )}
      <BottomNav />
    </div>
  )
}
