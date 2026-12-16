import { useEffect } from 'react'
import '../AuthPages.css'

export function AuthField({
  id,
  label,
  icon,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  inputMode,
  invalid = false,
  inputRef,
  onToggleVisibility,
  visible = false,
  visibilityLabel = 'Show password',
}) {
  const inputType = onToggleVisibility ? (visible ? 'text' : 'password') : type

  return (
    <div className="auth-field">
      <label className="auth-field__label" htmlFor={id}>{label}</label>
      <span className="auth-field__control">
        <span className="material-symbols-outlined auth-field__icon" aria-hidden="true">
          {icon}
        </span>
        <input
          ref={inputRef}
          id={id}
          type={inputType}
          className={onToggleVisibility ? 'auth-field__input--password' : undefined}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          aria-invalid={invalid || undefined}
        />
        {onToggleVisibility && (
          <button
            className="auth-password-toggle"
            type="button"
            aria-label={visible ? `Hide ${label.toLowerCase()}` : visibilityLabel}
            onClick={onToggleVisibility}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              {visible ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        )}
      </span>
    </div>
  )
}

function Brand() {
  return (
    <a className="auth-brand" href="/" aria-label="NalVazhi home">
      <span className="auth-brand__icon">
        <span className="material-symbols-outlined" aria-hidden="true">
          directions_bus
        </span>
      </span>
      <span className="auth-brand__copy">
        <span className="auth-brand__name">NalVazhi (நல்வழி)</span>
        <span className="auth-brand__tagline">Smart Travel Companion</span>
      </span>
    </a>
  )
}

export default function AuthLayout({ mode, children }) {
  const isLogin = mode === 'login'

  useEffect(() => {
    document.title = `${isLogin ? 'Login' : 'Register'} — NalVazhi (நல்வழி)`
  }, [isLogin])

  return (
    <div className="auth-page">
      <header className="auth-header">
        <div className="auth-header__inner">
          <Brand />
          <a className="auth-home-link" href="/">
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            Back to Home
          </a>
        </div>
      </header>

      <main className="auth-main">
        <div className="auth-content">
          <section className="auth-intro" aria-labelledby="auth-heading">
            <div className="auth-intro__copy">
              <span className="auth-kicker">Tamil Nadu Public Transport</span>
              <h1 id="auth-heading">
                {isLogin ? (
                  <>Welcome back to <span>NalVazhi</span> (நல்வழி)</>
                ) : (
                  <>Join <span>NalVazhi</span> (நல்வழி) today</>
                )}
              </h1>
              <p>
                {isLogin
                  ? 'A smarter, safer and more accessible journey for everyone. Sign in to access saved bus routes, senior citizen support, and accessibility updates.'
                  : 'A smarter, safer and more accessible journey for everyone. Create your commuter profile to save frequent bus stands, explore metro connections, and report stop accessibility.'}
              </p>
            </div>
            <figure className="auth-illustration">
              <img
                src="/nalvazhi-auth-transit.png"
                alt="Illustration of Tamil Nadu public transport with a yellow and red bus, elevated metro train, and commuters at a bus shelter"
              />
              <figcaption>
                <span>BUS • METRO • ACCESS</span>
                <span>{isLogin ? 'One companion for every stop' : 'Built for every Tamil Nadu commuter'}</span>
              </figcaption>
            </figure>
          </section>

          <section className="auth-card" aria-label={isLogin ? 'Login' : 'Registration'}>
            <nav className="auth-mode-tabs" aria-label="Account options">
              <a href="/login" aria-current={isLogin ? 'page' : undefined}>
                Login
              </a>
              <a href="/register" aria-current={!isLogin ? 'page' : undefined}>
                Register
              </a>
            </nav>
            {children}
            <div className="auth-card__prompt">
              {isLogin ? (
                <p>
                  Don&apos;t have an account? <a href="/register">Register</a>
                </p>
              ) : (
                <p>
                  Already have an account? <a href="/login">Login</a>
                </p>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
