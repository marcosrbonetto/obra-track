import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const AppContext = createContext<any>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession]       = useState<any>(null)
  const [loading, setLoading]       = useState(true)
  const [theme, setTheme]           = useState<string>(() => localStorage.getItem('ot_theme') || 'light')
  const [proyectos, setProyectos]   = useState<any[]>([])
  const [proyectoActivo, setProyectoActivoState] = useState<any>(null)
  const [cotizFuente, setCotizFuenteState] = useState<string>(
    () => localStorage.getItem('ot_cotiz_fuente') || 'infodolar_cba'
  )

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('ot_theme', theme)
  }, [theme])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setSession(session)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) { setProyectos([]); return }
    loadProyectos()
  }, [session])

  const loadProyectos = useCallback(async () => {
    const { data, error } = await supabase
      .from('proyectos')
      .select('*, proyecto_usuarios!inner(rol, user_id)')
      .order('created_at', { ascending: true })
    if (!error && data) {
      setProyectos(data)
      const saved = localStorage.getItem('ot_proyecto_activo')
      const found = data.find((p: any) => p.id === saved) || data[0] || null
      setProyectoActivoState(found)
    }
  }, [])

  const setProyectoActivo = useCallback((proyecto: any) => {
    setProyectoActivoState(proyecto)
    if (proyecto) localStorage.setItem('ot_proyecto_activo', proyecto.id)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(t => (t === 'light' ? 'dark' : 'light'))
  }, [])

  const setCotizFuente = useCallback((f: string) => {
    setCotizFuenteState(f)
    localStorage.setItem('ot_cotiz_fuente', f)
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    localStorage.removeItem('ot_proyecto_activo')
  }, [])

  const userRole = proyectoActivo
    ? proyectoActivo.proyecto_usuarios?.find((u: any) => u.user_id === session?.user?.id)?.rol
    : null

  return (
    <AppContext.Provider value={{
      session, loading, theme, toggleTheme,
      proyectos, proyectoActivo, setProyectoActivo, loadProyectos,
      cotizFuente, setCotizFuente,
      userRole, isAdmin: userRole === 'admin',
      signOut, user: session?.user,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = (): any => useContext(AppContext)
