import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function AuthPage() {
  const [mode, setMode]         = useState<'login' | 'signup'>('login')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const [needsConfirm, setNeedsConfirm] = useState(false)
  const [resent, setResent]     = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError('')

    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message === 'Email not confirmed'
        ? 'Confirmá tu email antes de ingresar.'
        : error.message)
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) {
        setError(error.message)
      } else if (data.user && !data.session) {
        // Supabase requires email confirmation
        setNeedsConfirm(true)
      }
      // If data.session exists, confirmation is disabled → auto-login handled by onAuthStateChange
    }
    setLoading(false)
  }

  async function handleResend() {
    setResent(false)
    await supabase.auth.resend({ type: 'signup', email })
    setResent(true)
  }

  // ── Email confirmation screen ─────────────────────────────
  if (needsConfirm) {
    return (
      <div className="auth-page">
        <div className="auth-logo">
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
            <path d="M4 10l14 9 14-9" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="2" y="6" width="32" height="24" rx="3" stroke="white" strokeWidth="2.5" />
          </svg>
        </div>
        <div>
          <div className="auth-title">Revisá tu email</div>
          <div className="auth-sub" style={{ marginTop: 8 }}>
            Enviamos un link de confirmación a<br />
            <strong style={{ color: 'var(--color-text-primary)' }}>{email}</strong>
          </div>
        </div>
        <div style={{ background: 'var(--bg-section)', borderRadius: 12, padding: '14px 16px', width: '100%', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
          1. Abrí el email de Supabase<br />
          2. Click en "Confirm your mail"<br />
          3. Volvé acá y hacé login
        </div>
        <button
          className="submit-btn compra"
          style={{ width: '100%' }}
          onClick={() => { setNeedsConfirm(false); setMode('login') }}
        >
          Ir a iniciar sesión
        </button>
        <button
          className="btn-ghost"
          style={{ width: '100%' }}
          onClick={handleResend}
          disabled={resent}
        >
          {resent ? '✓ Email reenviado' : 'Reenviar email de confirmación'}
        </button>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
          También podés desactivar la confirmación en<br />
          Supabase → Authentication → Settings → "Enable email confirmations" OFF
        </div>
      </div>
    )
  }

  // ── Login / Signup form ───────────────────────────────────
  return (
    <div className="auth-page">
      <div className="auth-logo">
        <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
          <rect x="4" y="4" width="12" height="12" rx="3" fill="white" />
          <rect x="20" y="4" width="12" height="12" rx="3" fill="white" opacity=".65" />
          <rect x="4" y="20" width="12" height="12" rx="3" fill="white" opacity=".65" />
          <rect x="20" y="20" width="12" height="12" rx="3" fill="white" opacity=".3" />
        </svg>
      </div>
      <div>
        <div className="auth-title">ObraTrack</div>
        <div className="auth-sub" style={{ marginTop: 6 }}>Gestión de gastos para obras · Córdoba</div>
      </div>

      <form onSubmit={handleSubmit} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <input
          className="auth-field" type="email" placeholder="Email"
          value={email} onChange={e => setEmail(e.target.value)}
          required autoComplete="email"
        />
        <input
          className="auth-field" type="password" placeholder="Contraseña (mínimo 6 caracteres)"
          value={password} onChange={e => setPassword(e.target.value)}
          required minLength={6}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        />
        {error && <div className="auth-error">{error}</div>}
        <button type="submit" className="submit-btn compra" style={{ marginTop: 4 }} disabled={loading}>
          {loading ? 'Cargando…' : mode === 'login' ? 'Ingresar' : 'Crear cuenta'}
        </button>
      </form>

      <button
        className="btn-ghost" style={{ width: '100%' }}
        onClick={() => { setMode(m => m === 'login' ? 'signup' : 'login'); setError('') }}
      >
        {mode === 'login' ? '¿No tenés cuenta? Registrate' : '¿Ya tenés cuenta? Ingresá'}
      </button>
    </div>
  )
}
