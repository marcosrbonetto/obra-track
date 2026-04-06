import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'

export default function PersonasPage() {
  const { proyectoActivo, isAdmin } = useApp()
  const navigate = useNavigate()
  const [personas, setPersonas] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<any>(null) // persona being edited
  const [nombre, setNombre] = useState('')
  const [rol, setRol] = useState('dueno')
  const [notas, setNotas] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    if (!proyectoActivo) return
    setLoading(true)
    const { data } = await supabase
      .from('personas')
      .select('*')
      .eq('proyecto_id', proyectoActivo.id)
      .order('rol').order('nombre')
    setPersonas(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [proyectoActivo])

  function openNew() {
    setEditing(null); setNombre(''); setRol('dueno'); setNotas(''); setShowForm(true)
  }

  function openEdit(p) {
    setEditing(p); setNombre(p.nombre); setRol(p.rol); setNotas(p.notas || ''); setShowForm(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!nombre.trim()) return
    setSaving(true)
    if (editing) {
      await supabase.from('personas').update({ nombre: nombre.trim(), rol, notas: notas || null }).eq('id', editing.id)
    } else {
      await supabase.from('personas').insert({ proyecto_id: proyectoActivo.id, nombre: nombre.trim(), rol, notas: notas || null })
    }
    setSaving(false); setShowForm(false); load()
  }

  async function toggleActivo(p) {
    if (!isAdmin) return
    await supabase.from('personas').update({ activo: !p.activo }).eq('id', p.id)
    load()
  }

  const duenos = personas.filter(p => p.rol === 'dueno')
  const contratistas = personas.filter(p => p.rol === 'contratista')

  const PersonaCard = ({ p }) => (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '12px 16px', borderBottom: '0.5px solid var(--divider)',
      opacity: p.activo ? 1 : 0.5,
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
        background: p.rol === 'contratista' ? '#EEEDFE' : '#E6F1FB',
        color: p.rol === 'contratista' ? '#3C3489' : '#0C447C',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 14, fontWeight: 500,
      }}>
        {p.nombre.slice(0, 2).toUpperCase()}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--text)' }}>{p.nombre}</div>
        {p.notas && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>{p.notas}</div>}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {!p.activo && (
          <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-section)', padding: '2px 8px', borderRadius: 100 }}>
            inactivo
          </span>
        )}
        {isAdmin && (
          <div style={{ display: 'flex', gap: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--orange)', cursor: 'pointer', fontWeight: 500 }} onClick={() => openEdit(p)}>
              Editar
            </span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)', cursor: 'pointer' }} onClick={() => toggleActivo(p)}>
              {p.activo ? 'Desactivar' : 'Activar'}
            </span>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="page">
      <div className="page-header">
        <div className="header-back" onClick={() => navigate('/config')}>
          <svg width="8" height="13" viewBox="0 0 8 13" fill="none">
            <path d="M7 1L1 6.5 7 12" stroke="#E86A2B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Config
        </div>
        <span className="header-title">Personas</span>
        {isAdmin && (
          <span style={{ fontSize: 14, color: 'var(--orange)', cursor: 'pointer', fontWeight: 500 }} onClick={openNew}>
            + Nueva
          </span>
        )}
      </div>

      {loading ? (
        <div className="empty-state"><div className="spinner" /></div>
      ) : (
        <>
          {duenos.length > 0 && (
            <div style={{ margin: '12px 16px 8px' }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.3px' }}>
                DUEÑOS
              </div>
              <div className="card">
                {duenos.map(p => <PersonaCard key={p.id} p={p} />)}
              </div>
            </div>
          )}

          {contratistas.length > 0 && (
            <div style={{ margin: '0 16px 8px' }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.3px' }}>
                CONTRATISTAS
              </div>
              <div className="card">
                {contratistas.map(p => <PersonaCard key={p.id} p={p} />)}
              </div>
            </div>
          )}

          {personas.length === 0 && (
            <div className="empty-state" style={{ marginTop: 48 }}>
              <div style={{ fontSize: 40 }}>👷</div>
              <div className="empty-title">Sin personas</div>
              <div className="empty-sub">Agregá los dueños y contratistas del proyecto</div>
              {isAdmin && (
                <button className="submit-btn compra" style={{ width: 180, marginTop: 16 }} onClick={openNew}>
                  + Agregar persona
                </button>
              )}
            </div>
          )}
        </>
      )}

      {/* Form modal */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 200, display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ background: 'var(--bg-card)', width: '100%', maxWidth: 430, margin: '0 auto', borderRadius: '20px 20px 0 0', padding: '16px 20px 40px' }}>
            <div style={{ width: 36, height: 4, background: 'var(--divider)', borderRadius: 100, margin: '0 auto 16px' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: 17, fontWeight: 500, color: 'var(--text)' }}>
                {editing ? 'Editar persona' : 'Nueva persona'}
              </span>
              <span style={{ color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16 }} onClick={() => setShowForm(false)}>×</span>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 5, fontWeight: 500 }}>NOMBRE</div>
                <input
                  className="auth-field" placeholder="ej: Marcos, Sergio…"
                  value={nombre} onChange={e => setNombre(e.target.value)} required autoFocus
                />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 500 }}>ROL</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['dueno', 'contratista'].map(r => (
                    <div
                      key={r}
                      style={{
                        flex: 1, padding: '10px', borderRadius: 10, textAlign: 'center',
                        fontSize: 14, fontWeight: 500, cursor: 'pointer',
                        background: rol === r ? (r === 'contratista' ? '#EEEDFE' : '#E6F1FB') : 'var(--bg-section)',
                        color: rol === r ? (r === 'contratista' ? '#3C3489' : '#185FA5') : 'var(--text-muted)',
                        border: `1.5px solid ${rol === r ? (r === 'contratista' ? '#AFA9EC' : '#85B7EB') : 'transparent'}`,
                      }}
                      onClick={() => setRol(r)}
                    >
                      {r === 'dueno' ? 'Dueño' : 'Contratista'}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 5, fontWeight: 500 }}>NOTAS (opcional)</div>
                <input
                  className="auth-field" placeholder="ej: pozos y armado, electricidad…"
                  value={notas} onChange={e => setNotas(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button type="button" className="btn-ghost" style={{ flex: 1 }} onClick={() => setShowForm(false)}>Cancelar</button>
                <button type="submit" className="submit-btn compra" style={{ flex: 2 }} disabled={saving}>
                  {saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Agregar persona'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
