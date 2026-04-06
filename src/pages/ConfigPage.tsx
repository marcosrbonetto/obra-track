import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { supabase, COTIZ_SOURCES } from '../lib/supabase'

export default function ConfigPage() {
  const navigate = useNavigate()
  const { theme, toggleTheme, proyectoActivo, cotizFuente, setCotizFuente, isAdmin, user, loadProyectos } = useApp()
  const [usuarios, setUsuarios]   = useState<any[]>([])
  const [nombre, setNombre]       = useState(proyectoActivo?.nombre || '')
  const [saving, setSaving]       = useState(false)

  useEffect(() => {
    if (!proyectoActivo) return
    setNombre(proyectoActivo.nombre)
    supabase.from('proyecto_usuarios')
      .select('*, profiles:user_id(email)')
      .eq('proyecto_id', proyectoActivo.id)
      .then(({ data }) => setUsuarios(data || []))
  }, [proyectoActivo])

  async function saveNombre() {
    if (!isAdmin || !proyectoActivo || nombre === proyectoActivo.nombre) return
    setSaving(true)
    await supabase.from('proyectos').update({ nombre }).eq('id', proyectoActivo.id)
    await loadProyectos()
    setSaving(false)
  }

  async function toggleRol(pu: any) {
    if (!isAdmin || pu.user_id === user?.id) return
    const newRol = pu.rol === 'admin' ? 'viewer' : 'admin'
    await supabase.from('proyecto_usuarios').update({ rol: newRol }).eq('id', pu.id)
    setUsuarios(prev => prev.map((u: any) => u.id === pu.id ? { ...u, rol: newRol } : u))
  }

  const Toggle = ({ on, onToggle }: { on: boolean; onToggle: () => void }) => (
    <div className={`toggle ${on ? 'on' : 'off'}`} onClick={onToggle}>
      <div className="toggle-knob" />
    </div>
  )

  const initials = (email: string = '') => email.split('@')[0].slice(0, 2).toUpperCase()

  return (
    <div className="page">
      <div className="page-header">
        <div className="header-back" onClick={() => navigate(-1)}>
          <svg width="8" height="13" viewBox="0 0 8 13" fill="none"><path d="M7 1L1 6.5 7 12" stroke="#E86A2B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
          Atrás
        </div>
        <span className="header-title">Configuración</span>
        <div style={{ width: 48 }} />
      </div>

      {/* Apariencia */}
      <div className="section-group">
        <div className="section-label">APARIENCIA</div>
        <div className="card">
          <div className="row" onClick={toggleTheme}>
            <div className="row-icon" style={{ background: '#2C2C2E' }}>
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M7.5 1v1M7.5 13v1M1 7.5H2M13 7.5h1M3.1 3.1l.7.7M11.2 11.2l.7.7M3.1 11.9l.7-.7M11.2 3.8l.7-.7" stroke="#F2F2F7" strokeWidth="1.3" strokeLinecap="round"/><circle cx="7.5" cy="7.5" r="2.5" stroke="#F2F2F7" strokeWidth="1.3"/></svg>
            </div>
            <div className="row-body">
              <div className="row-label">Tema oscuro</div>
              <div className="row-sub">{theme === 'dark' ? 'Activo' : 'Desactivado'}</div>
            </div>
            <Toggle on={theme === 'dark'} onToggle={toggleTheme} />
          </div>
        </div>
      </div>

      {/* Proyecto */}
      {proyectoActivo && (
        <div className="section-group">
          <div className="section-label">PROYECTO ACTIVO</div>
          <div className="card">
            <div className="row" style={{ cursor: 'default' }}>
              <div className="row-body"><div className="row-label">Nombre</div></div>
              <input
                style={{ background: 'transparent', border: 'none', outline: 'none', fontSize: 15, color: 'var(--text-muted)', textAlign: 'right', fontFamily: 'inherit', width: 160 }}
                value={nombre} onChange={e => setNombre(e.target.value)} onBlur={saveNombre} disabled={!isAdmin}
              />
              {saving && <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 6 }}>…</span>}
            </div>
            <div className="row">
              <div className="row-body">
                <div className="row-label">Sin terreno en totales</div>
                <div className="row-sub">Excluye terreno del acumulado</div>
              </div>
              <Toggle
                on={proyectoActivo.excluir_terreno}
                onToggle={async () => {
                  if (!isAdmin) return
                  await supabase.from('proyectos').update({ excluir_terreno: !proyectoActivo.excluir_terreno }).eq('id', proyectoActivo.id)
                  loadProyectos()
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Cotización */}
      <div className="section-group">
        <div className="section-label">COTIZACIÓN USD — DEFAULT</div>
        <div className="card">
          {Object.entries(COTIZ_SOURCES).map(([key, src]) => (
            <div key={key} className="row" style={{ background: cotizFuente === key ? 'rgba(234,243,222,0.25)' : 'transparent' }} onClick={() => setCotizFuente(key)}>
              <div style={{ width: 20, height: 20, borderRadius: '50%', border: `2px solid ${cotizFuente === key ? '#34C759' : 'var(--text-hint)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 12, flexShrink: 0 }}>
                {cotizFuente === key && <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#34C759' }} />}
              </div>
              <div className="row-body">
                <div className="row-label" style={{ fontSize: 14 }}>{src.label}</div>
                <div className="row-sub">{src.sub}</div>
              </div>
              {cotizFuente === key && <span style={{ fontSize: 12, color: '#3B6D11', fontWeight: 500 }}>Activo</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Personas del proyecto */}
      <div className="section-group">
        <div className="section-label">PERSONAS DEL PROYECTO</div>
        <div className="card">
          <div className="row" onClick={() => navigate('/config/personas')}>
            <div className="row-body">
              <div className="row-label">Dueños y contratistas</div>
              <div className="row-sub">Agregar, editar, activar personas</div>
            </div>
            <span className="chevron">›</span>
          </div>
          <div className="row" onClick={() => navigate('/config/tags')}>
            <div className="row-body">
              <div className="row-label">Tags de gastos</div>
              <div className="row-sub">Administrar categorías</div>
            </div>
            <span className="chevron">›</span>
          </div>
        </div>
      </div>

      {/* Usuarios */}
      <div className="section-group">
        <div className="section-label">USUARIOS Y ACCESOS</div>
        <div className="card">
          {usuarios.map((pu: any) => (
            <div key={pu.id} className="row" onClick={() => toggleRol(pu)}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#E6F1FB', color: '#0C447C', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 500, marginRight: 10, flexShrink: 0 }}>
                {initials(pu.profiles?.email || 'U')}
              </div>
              <div className="row-body">
                <div className="row-label" style={{ fontSize: 14 }}>{pu.user_id === user?.id ? `Vos` : pu.profiles?.email || 'Usuario'}</div>
                <div className="row-sub">{pu.rol === 'admin' ? 'Acceso completo' : 'Solo carga y visualiza'}</div>
              </div>
              <span className={`badge ${pu.rol}`}>{pu.rol}</span>
              {pu.user_id !== user?.id && isAdmin && <span className="chevron" style={{ marginLeft: 4 }}>›</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Backup */}
      <div className="section-group">
        <div className="section-label">DATOS</div>
        <div className="card">
          <div className="row" onClick={async () => {
            if (!proyectoActivo) return
            const { data } = await supabase.from('gastos').select('*').eq('proyecto_id', proyectoActivo.id)
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a'); a.href = url; a.download = `${proyectoActivo.nombre}-backup.json`; a.click()
          }}>
            <div className="row-body"><div className="row-label">Exportar datos (JSON)</div><div className="row-sub">Backup completo del proyecto</div></div>
            <span className="chevron">›</span>
          </div>
          <div className="row" style={{ cursor: 'default' }}>
            <div className="row-body"><div className="row-label">Sincronización</div><div className="row-sub">Supabase · tiempo real</div></div>
            <div style={{ width: 8, height: 8, background: '#34C759', borderRadius: '50%' }} />
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-hint)', padding: '12px 0 24px' }}>
        ObraTrack v2.0 · Córdoba, Argentina
      </div>
    </div>
  )
}
