import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { supabase, fetchCotizacion, COTIZ_SOURCES } from '../lib/supabase'

const TIPO_CFG: Record<string, { label: string; btnClass: string; color: string }> = {
  compra:  { label: 'Compra',  btnClass: 'compra',  color: '#E86A2B' },
  pago_mo: { label: 'Pago MO', btnClass: 'pago_mo', color: '#E24B4A' },
  pozo:    { label: 'Pozo',    btnClass: 'pozo',    color: '#534AB7' },
}

function todayStr() {
  // Always return a valid yyyy-mm-dd string for the date input (fixes iOS Safari empty picker)
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function parseMonto(v: string): number | null {
  // Accepts: 1500000 / 1.500.000 / 1,500,000 / 1500.50
  const s = v.replace(/\s/g, '').replace(/\./g, '').replace(',', '.')
  const n = parseFloat(s)
  return isNaN(n) ? null : n
}

export default function NuevoGastoPage() {
  const navigate = useNavigate()
  const { proyectoActivo, cotizFuente, user } = useApp()

  const [tipo, setTipo]           = useState('compra')
  const [descripcion, setDesc]    = useState('')
  const [proveedor, setProv]      = useState('')
  const [montoArs, setMontoArs]   = useState('')
  const [cotizacion, setCotiz]    = useState('')
  const [cotizSrc, setCotizSrc]   = useState(cotizFuente)
  const [cotizLoading, setCotizL] = useState(false)
  const [showSrc, setShowSrc]     = useState(false)
  const [personaId, setPersonaId] = useState<string | null>(null)
  const [tags, setTags]           = useState<string[]>([])
  const [fecha, setFecha]         = useState(todayStr())
  const [factFile, setFactFile]   = useState<File | null>(null)
  const [factPreview, setFactPrev]= useState<string | null>(null)
  const [saving, setSaving]       = useState(false)
  const [error, setError]         = useState('')
  const [personas, setPersonas]   = useState<any[]>([])
  const [allTags, setAllTags]     = useState<any[]>([])

  useEffect(() => {
    if (!proyectoActivo) return
    supabase.from('personas').select('*').eq('proyecto_id', proyectoActivo.id).eq('activo', true).then(({ data }) => setPersonas(data || []))
    supabase.from('tags').select('*').eq('proyecto_id', proyectoActivo.id).then(({ data }) => setAllTags(data || []))
  }, [proyectoActivo])

  const loadCotiz = useCallback(async (source: string) => {
    if (source === 'manual') return
    setCotizL(true)
    const val = await fetchCotizacion(source)
    if (val) setCotiz(String(val))
    setCotizL(false)
  }, [])

  useEffect(() => { loadCotiz(cotizSrc) }, [cotizSrc, loadCotiz])

  // If tipo = pozo, redirect to pozo page directly
  useEffect(() => {
    if (tipo === 'pozo') navigate('/pozo')
  }, [tipo, navigate])

  const monto = parseMonto(montoArs)
  const cotizNum = parseFloat(cotizacion)
  const montoUsd = monto && cotizNum > 0 ? (monto / cotizNum) : null

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setFactFile(f)
    setFactPrev(URL.createObjectURL(f))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!proyectoActivo) return setError('Seleccioná un proyecto')
    if (!descripcion.trim()) return setError('Ingresá una descripción')
    if (!monto || monto <= 0) return setError('El monto debe ser un número mayor a 0')
    if (!cotizNum || cotizNum <= 0) return setError('Ingresá la cotización USD')

    setSaving(true); setError('')

    let factura_url: string | null = null
    if (factFile) {
      const path = `${proyectoActivo.id}/${Date.now()}_${factFile.name.replace(/\s/g, '_')}`
      const { error: upErr } = await supabase.storage.from('facturas').upload(path, factFile)
      if (!upErr) {
        const { data: { publicUrl } } = supabase.storage.from('facturas').getPublicUrl(path)
        factura_url = publicUrl
      }
    }

    const { error: insErr } = await supabase.from('gastos').insert({
      proyecto_id:       proyectoActivo.id,
      persona_id:        personaId || null,
      tipo,
      descripcion:       descripcion.trim(),
      proveedor:         proveedor.trim() || null,
      monto_ars:         monto,
      cotizacion_usd:    cotizNum,
      cotizacion_fuente: cotizSrc,
      fecha,
      factura_url,
      tags,
    })

    if (insErr) { setError(insErr.message); setSaving(false) }
    else navigate('/')
  }

  const initials = (name: string = '') => name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
  const tipoCfg = TIPO_CFG[tipo]

  return (
    <div className="page" style={{ paddingBottom: 32 }}>
      {/* Header */}
      <div style={{ background: 'var(--bg-card)', borderBottom: '0.5px solid var(--divider)', padding: '14px 20px 0', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <span style={{ fontSize: 16, color: 'var(--text-muted)', cursor: 'pointer' }} onClick={() => navigate(-1)}>Cancelar</span>
          <span style={{ fontSize: 17, fontWeight: 500, color: 'var(--text)' }}>Nuevo registro</span>
          <span style={{ fontSize: 16, color: tipoCfg.color, fontWeight: 500, cursor: 'pointer' }} onClick={handleSubmit}>Guardar</span>
        </div>
        <div className="type-toggle">
          {Object.entries(TIPO_CFG).map(([key, cfg]) => (
            <div key={key} className={`tt-opt ${tipo === key ? `active-${key}` : ''}`} onClick={() => setTipo(key)}>
              {cfg.label}
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ flex: 1 }}>
        {/* Monto */}
        <div className="form-section" style={{ marginTop: 14 }}>
          <div className="form-label">MONTO</div>
          <div className="form-field">
            <div className="form-row">
              <div className="field-icon" style={{ background: '#FDF0E8' }}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="#854F0B" strokeWidth="1.3"/><path d="M7 4v6M5.5 5.5h2a1 1 0 010 2h-1a1 1 0 000 2H8" stroke="#854F0B" strokeWidth="1.3" strokeLinecap="round"/></svg>
              </div>
              <span className="field-lbl">ARS $</span>
              <input
                className="field-input"
                type="text" inputMode="numeric"
                placeholder="ej: 150000"
                value={montoArs}
                onChange={e => {
                  // Only allow digits, dots, commas
                  const v = e.target.value.replace(/[^0-9.,]/g, '')
                  setMontoArs(v)
                }}
              />
            </div>
            <div className="form-row" style={{ background: 'rgba(234,243,222,0.25)' }}>
              <div className="field-icon" style={{ background: '#EAF3DE' }}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="#3B6D11" strokeWidth="1.3"/><path d="M9 5.5H6a1.5 1.5 0 000 3h2a1.5 1.5 0 010 3H5" stroke="#3B6D11" strokeWidth="1.3" strokeLinecap="round"/></svg>
              </div>
              <span className="field-lbl">USD</span>
              <span style={{ flex: 1, textAlign: 'right', fontSize: 16, fontWeight: 500, color: 'var(--text)' }}>
                {montoUsd ? `≈ ${montoUsd.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}
              </span>
              {cotizSrc !== 'manual' && (
                <span style={{ background: '#EAF3DE', color: '#27500A', fontSize: 11, fontWeight: 500, padding: '2px 8px', borderRadius: 100, marginLeft: 6 }}>auto</span>
              )}
              <div style={{ width: 24, height: 24, borderRadius: 6, background: 'var(--bg-section)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: 6, cursor: 'pointer' }} onClick={() => setShowSrc(s => !s)}>
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M9 2l2 2-7 7H2V9L9 2z" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinejoin="round"/></svg>
              </div>
            </div>
            {/* Cotiz row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', background: 'var(--bg-section)', borderTop: '0.5px solid var(--divider)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: cotizSrc === 'manual' ? '#EF9F27' : '#34C759' }} />
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{COTIZ_SOURCES[cotizSrc]?.label}</span>
              </div>
              {cotizSrc === 'manual' ? (
                <input
                  style={{ background: 'transparent', border: 'none', outline: 'none', fontSize: 13, fontWeight: 500, color: '#BA7517', textAlign: 'right', width: 90, fontFamily: 'inherit' }}
                  type="number" inputMode="numeric" placeholder="Cotización"
                  value={cotizacion} onChange={e => setCotiz(e.target.value)}
                />
              ) : (
                <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>
                  {cotizLoading ? 'Cargando…' : cotizacion ? `$${parseInt(cotizacion).toLocaleString('es-AR')} / USD` : '—'}
                </span>
              )}
            </div>
            {/* Source picker */}
            {showSrc && (
              <div style={{ borderTop: '0.5px solid var(--divider)' }}>
                {Object.entries(COTIZ_SOURCES).map(([key, src]) => (
                  <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: cotizSrc === key ? 'rgba(234,243,222,0.3)' : 'transparent', borderBottom: '0.5px solid var(--divider)', cursor: 'pointer' }}
                    onClick={() => { setCotizSrc(key); setShowSrc(false) }}>
                    <div style={{ width: 18, height: 18, borderRadius: '50%', border: `2px solid ${cotizSrc === key ? '#34C759' : 'var(--text-hint)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {cotizSrc === key && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#34C759' }} />}
                    </div>
                    <div>
                      <div style={{ fontSize: 14, color: 'var(--text)' }}>{src.label}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{src.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Fecha */}
        <div className="form-section">
          <div className="form-label">FECHA</div>
          <div className="form-field">
            <div className="form-row">
              <input type="date" style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', fontSize: 15, fontWeight: 500, color: 'var(--text)', fontFamily: 'inherit' }}
                value={fecha} onChange={e => setFecha(e.target.value || todayStr())} />
            </div>
          </div>
        </div>

        {/* Persona */}
        {personas.length > 0 && (
          <div className="form-section">
            <div className="form-label">PERSONA</div>
            <div className="form-field" style={{ padding: 0 }}>
              <div style={{ display: 'flex', gap: 10, padding: '12px 14px', overflowX: 'auto' }}>
                {personas.map((p: any) => (
                  <div key={p.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <div className={`persona-avatar ${personaId === p.id ? 'selected' : 'unselected'}`} onClick={() => setPersonaId(personaId === p.id ? null : p.id)}>
                      {initials(p.nombre)}
                    </div>
                    <span style={{ fontSize: 11, color: personaId === p.id ? '#185FA5' : 'var(--text-muted)', fontWeight: personaId === p.id ? 500 : 400 }}>{p.nombre}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Descripción + Proveedor */}
        <div className="form-section">
          <div className="form-label">DESCRIPCIÓN</div>
          <div className="form-field">
            <div className="form-row">
              <input className="field-input" style={{ textAlign: 'left', fontSize: 15 }} placeholder="¿Qué fue? (ej: Cemento Holcim 40u)" value={descripcion} onChange={e => setDesc(e.target.value)} />
            </div>
            <div className="form-row" style={{ borderTop: '0.5px solid var(--divider)' }}>
              <input className="field-input" style={{ textAlign: 'left', fontSize: 15, fontWeight: 400 }} placeholder="Proveedor (ej: Merlino, Sergio…)" value={proveedor} onChange={e => setProv(e.target.value)} />
            </div>
          </div>
        </div>

        {/* Tags */}
        {allTags.length > 0 && (
          <div className="form-section">
            <div className="form-label">TAG</div>
            <div className="form-field" style={{ padding: 0 }}>
              <div className="tags-wrap">
                {allTags.map((t: any) => (
                  <div key={t.id} className={`tag ${tags.includes(t.nombre) ? 'selected' : ''}`}
                    onClick={() => setTags(prev => prev.includes(t.nombre) ? prev.filter(x => x !== t.nombre) : [...prev, t.nombre])}>
                    {t.nombre}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Factura */}
        <div className="form-section">
          <div className="form-label">FACTURA / COMPROBANTE (opcional)</div>
          <div className="form-field" style={{ padding: 0, border: '0.5px dashed var(--divider)', background: 'var(--bg-card)' }}>
            {factPreview ? (
              <div style={{ padding: 10 }}>
                <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', height: 80 }}>
                  <img src={factPreview} alt="factura" style={{ width: '100%', height: 80, objectFit: 'cover' }} />
                  <button type="button" onClick={() => { setFactFile(null); setFactPrev(null) }}
                    style={{ position: 'absolute', top: 5, right: 5, width: 22, height: 22, borderRadius: '50%', background: '#fff', border: 'none', cursor: 'pointer', fontSize: 14, color: '#8E8E93' }}>×</button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '14px 16px', gap: 4 }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Foto del ticket o factura</span>
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, padding: '8px 12px 12px' }}>
              <label style={{ flex: 1, padding: 9, borderRadius: 8, background: '#E6F1FB', color: '#185FA5', fontSize: 13, fontWeight: 500, textAlign: 'center', cursor: 'pointer' }}>
                Cámara <input type="file" accept="image/*" capture="environment" onChange={handleFile} style={{ display: 'none' }} />
              </label>
              <label style={{ flex: 1, padding: 9, borderRadius: 8, background: 'var(--bg-section)', color: 'var(--text-muted)', fontSize: 13, fontWeight: 500, textAlign: 'center', cursor: 'pointer', border: '0.5px solid var(--divider)' }}>
                Galería <input type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />
              </label>
            </div>
          </div>
        </div>

        {error && <div style={{ padding: '0 16px 12px', fontSize: 13, color: 'var(--red)', textAlign: 'center' }}>{error}</div>}

        <div style={{ padding: '0 16px 8px' }}>
          <button type="submit" className={`submit-btn ${tipo}`} disabled={saving}>
            {saving ? 'Guardando…' : `Guardar ${TIPO_CFG[tipo].label.toLowerCase()}`}
          </button>
        </div>
      </form>
    </div>
  )
}
