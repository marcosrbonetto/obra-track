import { useNavigate, useLocation } from 'react-router-dom'

type NavItem = { path: string; label: string; fab?: boolean }

const NAV: NavItem[] = [
  { path: '/',        label: 'Inicio'   },
  { path: '/compras', label: 'Compras'  },
  { path: '/nuevo',   label: 'Registrar', fab: true },
  { path: '/pagos',   label: 'Pagos MO' },
  { path: '/stats',   label: 'Stats'    },
]

function NavIcon({ path, active }: { path: string; active: boolean }) {
  const c = active ? '#E86A2B' : '#C7C7CC'
  if (path === '/') return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
      <path d="M3 11L11 3l8 8" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M5 9v10h12V9" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
  if (path === '/compras') return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
      <rect x="3" y="5" width="16" height="12" rx="2" stroke={c} strokeWidth="1.5"/>
      <path d="M7 5V4a4 4 0 018 0v1" stroke={c} strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
  if (path === '/pagos') return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
      <path d="M11 2L4 7v13h14V7L11 2z" stroke={c} strokeWidth="1.5" strokeLinejoin="round"/>
    </svg>
  )
  if (path === '/stats') return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
      <path d="M4 16l4-4 3 3 7-8" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
  return null
}

export default function BottomNav() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <nav className="bottom-nav">
      {NAV.map(item => {
        const active = pathname === item.path
        if (item.fab) return (
          <div key={item.path} className="nav-item" onClick={() => navigate('/nuevo')}>
            <div className="nav-fab">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M10 4v12M4 10h12" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
            <span className="nav-lbl" style={{ marginTop: 4 }}>Registrar</span>
          </div>
        )
        return (
          <div key={item.path} className="nav-item" onClick={() => navigate(item.path)}>
            <NavIcon path={item.path} active={active} />
            <span className={`nav-lbl${active ? ' active' : ''}`}>{item.label}</span>
            {active && <div className="nav-dot" />}
          </div>
        )
      })}
    </nav>
  )
}
