import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'

const COLORS = ['#378ADD','#1D9E75','#E86A2B','#534AB7','#E24B4A','#BA7517','#888780','#D4537E']

export default function TagsPage() {
  const { proyectoActivo, isAdmin } = useApp()
  const navigate = useNavigate()
  const [tags, setTags] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [nombre, setNombre] = useState('')
  const [color, setColor] = useState(COLORS[0])
  const [saving, setSaving] = useState(false)

  async function load() {
    if (!proyectoActivo) return
    const { data } = await supabase.from('tags').select('*').eq('proyecto_id', proyectoActivo.id).order('nombre')
    setTags(data || [])
  }

  useEffect(() => { load() }, [proyectoActivo])

  async function handleSave(e) {
    e.preventDefault()
    if (!nombre.trim()) return
    setSaving(true)
    await supabase.from('tags').insert({ proyecto_id: proyectoActivo.id, nombre: nombre.trim().toLowerCase(), color })
    setNombre(''); setSaving(false); setShowForm(false); load()
  }

  async function handleDelete(id) {
    if (!isAdmin) return
    await supabase.from('tags').delete().eq('id', id)
    load()
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="header-back" onClick={() => navigate('/config')}>
          <svg width="8" height="13" viewBox="0 0 8 13" fill="none">
            <path d="M7 1L1 6.5 7 12" stroke="#E86A2B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Config
        </div>
        <span className="header-title">Tags</span>
        {isAdmin && (
          <span style={{ fontSize: 14, color: 'var(--orange)', cursor: 'pointer', fontWeight: 500 }} onClick={() => setShowForm(true)}>
            + Nuevo
          </span>
        )}
      </div>

      <div style={{ margin: '12px 16px' }}>
        <div className="card">
          {tags.length === 0 && (
            <div className="empty-state" style={{ padding: 32 }}>
              <div className="empty-sub">Sin tags. Los predeterminados se crean al crear una obra.</div>
            </div>
          )}
          {tags.map(t => (
            <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderBottom: '0.5px solid var(--divider)' }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: t.color, flexShrink: 0 }} />
              <span style={{ flex: 1, fontSize: 15, color: 'var(--text)' }}>{t.nombre}</span>
              {isAdmin && (
                <span style={{ fontSize: 13, color: 'var(--text-muted)', cursor: 'pointer' }} onClick={() => handleDelete(t.id)}>
                  eliminar
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 200, display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ background: 'var(--bg-card)', width: '100%', maxWidth: 430, margin: '0 auto', borderRadius: '20px 20px 0 0', padding: '16px 20px 40px' }}>
            <div style={{ width: 36, height: 4, background: 'var(--divider)', borderRadius: 100, margin: '0 auto 16px' }} />
            <div style={{ fontSize: 17, fontWeight: 500, color: 'var(--text)', marginBottom: 16 }}>Nuevo tag</div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                className="auth-field" placeholder="ej: materiales, electricidad…"
                value={nombre} onChange={e => setNombre(e.target.value)} required autoFocus
              />
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 500 }}>COLOR</div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {COLORS.map(c => (
                    <div key={c} style={{
                      width: 28, height: 28, borderRadius: '50%', background: c, cursor: 'pointer',
                      border: `3px solid ${color === c ? 'var(--text)' : 'transparent'}`,
                    }} onClick={() => setColor(c)} />
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button type="button" className="btn-ghost" style={{ flex: 1 }} onClick={() => setShowForm(false)}>Cancelar</button>
                <button type="submit" className="submit-btn compra" style={{ flex: 2 }} disabled={saving}>
                  {saving ? 'Guardando…' : 'Crear tag'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
