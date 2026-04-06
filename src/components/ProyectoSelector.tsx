import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { supabase } from '../lib/supabase'

export default function ProyectoSelector() {
  const { proyectos, proyectoActivo, setProyectoActivo, loadProyectos, user, isAdmin } = useApp()
  const [showNew, setShowNew]   = useState(false)
  const [nombre, setNombre]     = useState('')
  const [direccion, setDireccion] = useState('')
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState('')

  async function crearProyecto(e: React.FormEvent) {
    e.preventDefault()
    if (!nombre.trim()) return
    setSaving(true); setError('')
    const { data: proj, error: err } = await supabase
      .from('proyectos')
      .insert({ nombre: nombre.trim(), direccion: direccion.trim() || null })
      .select().single()
    if (err || !proj) { setError(err?.message || 'Error'); setSaving(false); return }
    await supabase.from('proyecto_usuarios').insert({ proyecto_id: proj.id, user_id: user.id, rol: 'admin' })
    await supabase.rpc('seed_proyecto', { pid: proj.id })
    await loadProyectos()
    setShowNew(false); setNombre(''); setDireccion(''); setSaving(false)
  }

  return (
    <>
      <div style={{ background: 'var(--bg-card)', borderBottom: '0.5px solid var(--divider)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 16px 2px' }}>
          <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', letterSpacing: '0.3px' }}>PROYECTO ACTIVO</span>
          {isAdmin && (
            <span style={{ fontSize: 13, color: 'var(--orange)', fontWeight: 500, cursor: 'pointer' }} onClick={() => setShowNew(true)}>
              + Nueva obra
            </span>
          )}
        </div>
        <div className="pill-row" style={{ padding: '8px 16px 12px' }}>
          {proyectos.map((p: any) => (
            <div
              key={p.id}
              className={`chip ${proyectoActivo?.id === p.id ? 'active' : 'inactive'}`}
              style={proyectoActivo?.id === p.id ? { background: p.color || 'var(--orange)' } : {}}
              onClick={() => setProyectoActivo(p)}
            >
              {p.nombre}
            </div>
          ))}
          {proyectos.length === 0 && (
            <div className="chip inactive" style={{ borderStyle: 'dashed' }} onClick={() => setShowNew(true)}>
              + Crear primera obra
            </div>
          )}
        </div>
      </div>

      {showNew && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 200, display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ background: 'var(--bg-card)', width: '100%', maxWidth: 430, margin: '0 auto', borderRadius: '20px 20px 0 0', padding: '16px 20px 40px' }}>
            <div style={{ width: 36, height: 4, background: 'var(--divider)', borderRadius: 100, margin: '0 auto 16px' }} />
            <div style={{ fontSize: 17, fontWeight: 500, color: 'var(--text)', marginBottom: 16 }}>Nueva obra</div>
            <form onSubmit={crearProyecto} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input className="auth-field" placeholder="Nombre (ej: Duplex 3)" value={nombre} onChange={e => setNombre(e.target.value)} required autoFocus />
              <input className="auth-field" placeholder="Dirección (opcional)" value={direccion} onChange={e => setDireccion(e.target.value)} />
              {error && <div className="auth-error">{error}</div>}
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button type="button" className="btn-ghost" style={{ flex: 1 }} onClick={() => setShowNew(false)}>Cancelar</button>
                <button type="submit" className="submit-btn compra" style={{ flex: 1 }} disabled={saving || !nombre.trim()}>
                  {saving ? 'Creando…' : 'Crear obra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
