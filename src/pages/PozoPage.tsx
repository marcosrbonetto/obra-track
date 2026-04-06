import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'
import BottomNav from '../components/BottomNav'

function fmt(n) {
  if (!n) return '$0'
  if (Math.abs(n) >= 1_000_000) return `$${(n/1_000_000).toFixed(1)}M`
  if (Math.abs(n) >= 1_000) return `$${Math.round(n/1_000).toLocaleString('es-AR')}K`
  return `$${Math.round(n).toLocaleString('es-AR')}`
}

export default function PozoPage() {
  const { proyectoActivo, isAdmin } = useApp()
  const navigate = useNavigate()
  const [movimientos, setMovimientos] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)

  // Form state
  const [dePersona, setDePersona] = useState('')
  const [aDestino, setADestino] = useState('')
  const [monto, setMonto] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [fecha, setFecha] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` })
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    if (!proyectoActivo) return
    setLoading(true)
    const { data } = await supabase
      .from('pozo')
      .select('*')
      .eq('proyecto_id', proyectoActivo.id)
      .order('fecha', { ascending: false })
    setMovimientos(data || [])
    setLoading(false)
  }, [proyectoActivo])

  useEffect(() => { load() }, [load])

  // Compute running balances per persona
  const saldos = {}
  ;[...movimientos].reverse().forEach(m => {
    saldos[m.de_persona] = (saldos[m.de_persona] || 0) + m.monto_ars
  })

  async function handleSave(e) {
    e.preventDefault()
    if (!dePersona.trim() || !aDestino.trim() || !monto) return
    setSaving(true)
    await supabase.from('pozo').insert({
      proyecto_id: proyectoActivo.id,
      de_persona: dePersona.trim(),
      a_destino: aDestino.trim(),
      monto_ars: parseFloat(monto.replace(/\./g,'').replace(',','.')),
      descripcion: descripcion.trim() || null,
      fecha,
    })
    setMonto(''); setDescripcion(''); setADestino('')
    setShowForm(false)
    setSaving(false)
    load()
  }

  async function handleDelete(id) {
    if (!isAdmin) return
    await supabase.from('pozo').delete().eq('id', id)
    load()
  }

  const personas = [...new Set(movimientos.map(m => m.de_persona))]

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ width: 48 }} />
        <span className="header-title">Pozo</span>
        <span
          style={{ fontSize: 14, color: 'var(--orange)', cursor: 'pointer', fontWeight: 500 }}
          onClick={() => setShowForm(true)}
        >
          + Nuevo
        </span>
      </div>

      {/* Saldos por persona */}
      {Object.keys(saldos).length > 0 && (
        <div style={{ padding: '12px 16px 4px' }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.3px' }}>
            SALDO ACUMULADO POR PERSONA
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {Object.entries(saldos).map(([persona, total]) => (
              <div key={persona} style={{
                background: 'var(--bg-card)', borderRadius: 12, padding: '10px 14px',
                border: '0.5px solid var(--border)', minWidth: 120, flex: 1,
              }}>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 3 }}>{persona}</div>
                <div style={{ fontSize: 18, fontWeight: 500, color: total >= 0 ? '#27500A' : '#A32D2D' }}>
                  {total >= 0 ? '+' : ''}{fmt(total)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Historial */}
      <div style={{ margin: '10px 16px 0' }}>
        <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.3px', padding: '4px 0' }}>
          HISTORIAL DE MOVIMIENTOS
        </div>
        <div className="card">
          {loading && (
            <div className="empty-state" style={{ padding: 32 }}><div className="spinner" /></div>
          )}
          {!loading && movimientos.length === 0 && (
            <div className="empty-state" style={{ padding: 32 }}>
              <div style={{ fontSize: 36 }}>🪙</div>
              <div className="empty-title">Sin movimientos</div>
              <div className="empty-sub">Registrá el primer movimiento del pozo</div>
            </div>
          )}
          {movimientos.map((m, i) => {
            // Compute running balance up to this point
            const runningBal = [...movimientos].slice(i).reduce((a, x) =>
              x.de_persona === m.de_persona ? a + x.monto_ars : a, 0)
            const isNeg = m.monto_ars < 0
            return (
              <div key={m.id} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '11px 16px',
                borderBottom: '0.5px solid var(--divider)',
              }}>
                <div style={{
                  width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                  background: isNeg ? '#FCEBEB' : '#EAF3DE',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="5.5" stroke={isNeg ? '#A32D2D' : '#3B6D11'} strokeWidth="1.4"/>
                    <path d={isNeg ? 'M5 8h6' : 'M5 8h6M8 5v6'} stroke={isNeg ? '#A32D2D' : '#3B6D11'} strokeWidth="1.4" strokeLinecap="round"/>
                  </svg>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>
                    {m.de_persona} → {m.a_destino}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                    {m.fecha}{m.descripcion ? ` · ${m.descripcion}` : ''}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, color: isNeg ? '#A32D2D' : 'var(--text)' }}>
                    {m.monto_ars >= 0 ? '+' : ''}{fmt(m.monto_ars)}
                  </div>
                  {isAdmin && (
                    <div
                      style={{ fontSize: 11, color: 'var(--text-hint)', cursor: 'pointer', marginTop: 2 }}
                      onClick={() => handleDelete(m.id)}
                    >
                      eliminar
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* New movement modal */}
      {showForm && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          zIndex: 200, display: 'flex', alignItems: 'flex-end',
        }}>
          <div style={{
            background: 'var(--bg-card)', width: '100%', maxWidth: 430,
            margin: '0 auto', borderRadius: '20px 20px 0 0', padding: '16px 20px 40px',
          }}>
            <div style={{ width: 36, height: 4, background: 'var(--divider)', borderRadius: 100, margin: '0 auto 16px' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: 17, fontWeight: 500, color: 'var(--text)' }}>Movimiento de pozo</span>
              <span style={{ color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16 }} onClick={() => setShowForm(false)}>×</span>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 5, fontWeight: 500 }}>DE PERSONA</div>
                  <input
                    className="auth-field" style={{ padding: '10px 12px', fontSize: 15 }}
                    placeholder="ej: Ricardo"
                    value={dePersona} onChange={e => setDePersona(e.target.value)} required
                    list="personas-list"
                  />
                  <datalist id="personas-list">
                    {personas.map(p => <option key={p} value={p} />)}
                  </datalist>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 5, fontWeight: 500 }}>A DESTINO</div>
                  <input
                    className="auth-field" style={{ padding: '10px 12px', fontSize: 15 }}
                    placeholder="ej: albañiles"
                    value={aDestino} onChange={e => setADestino(e.target.value)} required
                  />
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 5, fontWeight: 500 }}>MONTO ARS</div>
                <input
                  className="auth-field" style={{ padding: '10px 12px', fontSize: 15 }}
                  placeholder="ej: 500000 (negativo para retiro)"
                  inputMode="numeric"
                  value={monto} onChange={e => setMonto(e.target.value)} required
                />
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                  Usá número negativo (ej: -300000) para retiro del pozo
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 5, fontWeight: 500 }}>DESCRIPCIÓN</div>
                <input
                  className="auth-field" style={{ padding: '10px 12px', fontSize: 15 }}
                  placeholder="ej: venta 500 USD, para materiales…"
                  value={descripcion} onChange={e => setDescripcion(e.target.value)}
                />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 5, fontWeight: 500 }}>FECHA</div>
                <input
                  className="auth-field" type="date"
                  style={{ padding: '10px 12px', fontSize: 15 }}
                  value={fecha} onChange={e => setFecha(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button type="button" className="btn-ghost" style={{ flex: 1 }} onClick={() => setShowForm(false)}>
                  Cancelar
                </button>
                <button type="submit" className="submit-btn pozo" style={{ flex: 2 }} disabled={saving}>
                  {saving ? 'Guardando…' : 'Guardar movimiento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  )
}
