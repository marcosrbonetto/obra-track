import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'

const TIPO_LABEL = { compra: 'Compra', pago_mo: 'Pago MO', terreno: 'Terreno', pozo: 'Pozo' }
const TIPO_COLOR = { compra: '#3B6D11', pago_mo: '#A32D2D', terreno: '#854F0B', pozo: '#3C3489' }
const TIPO_BG    = { compra: '#EAF3DE', pago_mo: '#FCEBEB', terreno: '#FDF0E8', pozo: '#EEEDFE' }

export default function GastoDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin } = useApp()
  const [gasto, setGasto] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  useEffect(() => {
    supabase.from('gastos')
      .select('*, personas(nombre)')
      .eq('id', id)
      .single()
      .then(({ data }) => { setGasto(data); setLoading(false) })
  }, [id])

  async function handleDelete() {
    setDeleting(true)
    await supabase.from('gastos').delete().eq('id', id)
    navigate(-1)
  }

  if (loading) return (
    <div className="page flex-center"><div className="spinner" /></div>
  )
  if (!gasto) return (
    <div className="page">
      <div className="empty-state">
        <div className="empty-title">Gasto no encontrado</div>
        <button className="btn-ghost" onClick={() => navigate(-1)}>Volver</button>
      </div>
    </div>
  )

  const usd = gasto.monto_usd ? Math.round(gasto.monto_usd).toLocaleString('es-AR') : null

  const InfoRow = ({ label, value, valueColor }) => (
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'12px 16px', borderBottom:'0.5px solid var(--divider)' }}>
      <span style={{ fontSize:14, color:'var(--text-muted)' }}>{label}</span>
      <span style={{ fontSize:14, fontWeight:500, color: valueColor || 'var(--text)' }}>{value}</span>
    </div>
  )

  return (
    <div className="page">
      <div className="page-header">
        <div className="header-back" onClick={() => navigate(-1)}>
          <svg width="8" height="13" viewBox="0 0 8 13" fill="none">
            <path d="M7 1L1 6.5 7 12" stroke="#E86A2B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Atrás
        </div>
        <span className="header-title">Detalle</span>
        {isAdmin && (
          <span style={{ fontSize:14, color:'var(--red)', cursor:'pointer' }} onClick={() => setShowConfirm(true)}>
            Eliminar
          </span>
        )}
      </div>

      {/* Type badge + description */}
      <div style={{ padding:'20px 16px 12px', display:'flex', alignItems:'center', gap:12 }}>
        <div style={{
          width:48, height:48, borderRadius:14,
          background: TIPO_BG[gasto.tipo],
          display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
        }}>
          {gasto.tipo === 'pago_mo' ? (
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <path d="M11 2L4 7V20h14V7L11 2z" stroke={TIPO_COLOR[gasto.tipo]} strokeWidth="1.5" strokeLinejoin="round"/>
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <rect x="3" y="5" width="16" height="12" rx="2.5" stroke={TIPO_COLOR[gasto.tipo]} strokeWidth="1.5"/>
              <path d="M7 5V4a4 4 0 018 0v1" stroke={TIPO_COLOR[gasto.tipo]} strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          )}
        </div>
        <div>
          <div style={{ fontSize:17, fontWeight:500, color:'var(--text)', lineHeight:1.3 }}>{gasto.descripcion}</div>
          <span style={{
            display:'inline-block', marginTop:5, fontSize:11, fontWeight:500,
            padding:'2px 9px', borderRadius:100,
            background: TIPO_BG[gasto.tipo], color: TIPO_COLOR[gasto.tipo],
          }}>
            {TIPO_LABEL[gasto.tipo]}
          </span>
        </div>
      </div>

      {/* Montos highlight */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, padding:'0 16px 12px' }}>
        <div style={{ background:'var(--bg-card)', borderRadius:14, padding:'12px 14px', border:'0.5px solid var(--border)' }}>
          <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:4 }}>MONTO ARS</div>
          <div style={{ fontSize:20, fontWeight:500, color:'var(--text)' }}>
            ${gasto.monto_ars?.toLocaleString('es-AR')}
          </div>
        </div>
        <div style={{ background:'var(--bg-card)', borderRadius:14, padding:'12px 14px', border:'0.5px solid var(--border)' }}>
          <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:4 }}>MONTO USD</div>
          <div style={{ fontSize:20, fontWeight:500, color: gasto.tipo === 'pago_mo' ? '#A32D2D' : 'var(--text)' }}>
            {usd ? `USD ${usd}` : '—'}
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="section-group">
        <div className="card">
          <InfoRow label="Fecha" value={gasto.fecha} />
          <InfoRow label="Persona" value={gasto.personas?.nombre || '—'} />
          {gasto.proveedor && <InfoRow label="Proveedor" value={gasto.proveedor} />}
          <InfoRow
            label="Cotización USD"
            value={`$${gasto.cotizacion_usd?.toLocaleString('es-AR')} (${gasto.cotizacion_fuente === 'infodolar_cba' ? 'CBA' : gasto.cotizacion_fuente === 'blue_bsas' ? 'BsAs' : 'manual'})`}
          />
          {gasto.tags?.length > 0 && (
            <div style={{ padding:'12px 16px', borderBottom:'0.5px solid var(--divider)', display:'flex', gap:6, flexWrap:'wrap' }}>
              {gasto.tags.map(t => (
                <span key={t} className="tag selected" style={{ fontSize:12, padding:'4px 10px' }}>{t}</span>
              ))}
            </div>
          )}
          {gasto.notas && <InfoRow label="Notas" value={gasto.notas} />}
        </div>
      </div>

      {/* Factura */}
      {gasto.factura_url && (
        <div className="section-group">
          <div className="section-label">FACTURA</div>
          <div style={{ borderRadius:14, overflow:'hidden', border:'0.5px solid var(--border)' }}>
            <img
              src={gasto.factura_url}
              alt="Factura"
              style={{ width:'100%', display:'block', maxHeight:300, objectFit:'contain', background:'var(--bg-section)' }}
              onClick={() => window.open(gasto.factura_url, '_blank')}
            />
          </div>
        </div>
      )}

      {/* Edit button */}
      {isAdmin && (
        <div style={{ padding:'12px 16px 8px' }}>
          <button
            className="submit-btn compra"
            onClick={() => navigate(`/gasto/${id}/editar`)}
          >
            Editar gasto
          </button>
        </div>
      )}

      {/* Delete confirm modal */}
      {showConfirm && (
        <div style={{
          position:'fixed', inset:0, background:'rgba(0,0,0,0.5)',
          zIndex:200, display:'flex', alignItems:'flex-end',
        }}>
          <div style={{
            background:'var(--bg-card)', width:'100%', maxWidth:430,
            margin:'0 auto', borderRadius:'20px 20px 0 0', padding:'20px 20px 40px',
          }}>
            <div style={{ width:36, height:4, background:'var(--divider)', borderRadius:100, margin:'0 auto 16px' }} />
            <div style={{ fontSize:17, fontWeight:500, color:'var(--text)', marginBottom:8, textAlign:'center' }}>
              ¿Eliminar este gasto?
            </div>
            <div style={{ fontSize:14, color:'var(--text-muted)', textAlign:'center', marginBottom:24 }}>
              {gasto.descripcion} · ${gasto.monto_ars?.toLocaleString('es-AR')}
            </div>
            <div style={{ display:'flex', gap:10 }}>
              <button className="btn-ghost" style={{ flex:1 }} onClick={() => setShowConfirm(false)}>
                Cancelar
              </button>
              <button
                className="submit-btn pago_mo"
                style={{ flex:1 }}
                disabled={deleting}
                onClick={handleDelete}
              >
                {deleting ? 'Eliminando…' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
