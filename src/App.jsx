import { useEffect, useState } from 'react'
import './App.css'
import LoginPage from './pages/LoginPage.jsx'
import PlanJourneyPage from './pages/PlanJourneyPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import { API_BASE_URL } from './utils/api.js'

const navigationLinks = [
  { href: '/#home', label: 'Home' },
  { href: '/plan-journey', label: 'Plan Journey' },
  { href: '/#senior-citizens', label: 'Senior Citizens' },
  { href: '/#accessibility-reports', label: 'Accessibility Reports' },
]

function Icon({ children, className = '' }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden="true">
      {children}
    </span>
  )
}

function Brand({ footer = false }) {
  return (
    <a className={`brand${footer ? ' brand--footer' : ''}`} href="/#home">
      <span className="brand__mark">
        <Icon>{'directions_bus'}</Icon>
      </span>
      <span className="brand__copy">
        <span className="brand__name">NalVazhi</span>
        <span className="brand__tagline">Smart Travel Companion</span>
      </span>
    </a>
  )
}

function SiteHeader({ currentUser, onLogout, isLoggingOut, currentPage }) {
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Brand />
        <nav className="desktop-nav" aria-label="Primary navigation">
          {navigationLinks.map((link) => (
            <a
              className={`desktop-nav__link${link.label === currentPage ? ' desktop-nav__link--active' : ''}`}
              href={link.href}
              key={link.href}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="site-header__actions">
          {currentUser ? (
            <>
              <span className="site-header__user login-button">Hi, {currentUser.full_name}</span>
              <button
                className="button button--red login-button"
                type="button"
                onClick={onLogout}
                disabled={isLoggingOut}
              >
                {isLoggingOut ? 'Logging out…' : 'Logout'}
              </button>
            </>
          ) : <a className="button button--red login-button" href="/login">Login</a>}
          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((isOpen) => !isOpen)}
          >
            <Icon>{menuOpen ? 'close' : 'menu'}</Icon>
          </button>
        </div>
      </div>
      <nav
        className={`mobile-nav${menuOpen ? ' mobile-nav--open' : ''}`}
        id="mobile-nav"
        aria-label="Mobile navigation"
        hidden={!menuOpen}
      >
        {navigationLinks.map((link) => (
          <a
            className={`mobile-nav__link${link.label === currentPage ? ' mobile-nav__link--active' : ''}`}
            href={link.href}
            key={link.href}
            onClick={closeMenu}
          >
            {link.label}
          </a>
        ))}
        {currentUser ? (
          <>
            <span className="mobile-nav__user">Signed in as {currentUser.full_name}</span>
            <button
              className="button button--red mobile-nav__login"
              type="button"
              onClick={onLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? 'Logging out…' : 'Logout'}
            </button>
          </>
        ) : <a className="button button--red mobile-nav__login" href="/login" onClick={closeMenu}>Login</a>}
      </nav>
    </header>
  )
}

function JourneyPlanner() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [feedback, setFeedback] = useState('')

  function swapStops() {
    setFrom(to)
    setTo(from)
  }

  function handleSubmit(event) {
    event.preventDefault()
    const origin = from.trim() || 'Koyambedu CMBT'
    const destination = to.trim() || 'T. Nagar Bus Stand'
    setFeedback(
      `This demo is ready to plan a sample bus route from ${origin} to ${destination}. Route details and timings are illustrative, not live.`,
    )
  }

  return (
    <form className="journey-form" id="journey-form" onSubmit={handleSubmit}>
      <div className="journey-form__fields">
        <label className="field" htmlFor="from-input">
          <span className="field__label">From</span>
          <span className="field__control">
            <Icon className="field__icon">{'trip_origin'}</Icon>
            <input
              id="from-input"
              type="text"
              placeholder="e.g. Koyambedu CMBT"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </span>
        </label>
        <button
          className="swap-button"
          type="button"
          aria-label="Swap From and To stops"
          onClick={swapStops}
        >
          <Icon>{'swap_horiz'}</Icon>
        </button>
        <label className="field" htmlFor="to-input">
          <span className="field__label">To</span>
          <span className="field__control">
            <Icon className="field__icon">{'location_on'}</Icon>
            <input
              id="to-input"
              type="text"
              placeholder="e.g. T. Nagar Bus Stand"
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </span>
        </label>
      </div>
      <div className="journey-form__bottom">
        <p>Search city, town, and mofussil bus stands across Tamil Nadu.</p>
        <button className="button button--red journey-form__submit" type="submit">
          <Icon>{'directions_bus'}</Icon>
          Plan Journey
        </button>
      </div>
      {feedback && (
        <p className="journey-feedback" role="status" aria-live="polite">
          <Icon>{'info'}</Icon>
          {feedback}
        </p>
      )}
    </form>
  )
}

function TransitIllustration() {
  return (
    <figure className="transit-illustration">
      <img
        src="/tamil-nadu-transit.svg"
        alt="Hand-drawn Indian street doodle showing a Tamil Nadu yellow and red bus, auto-rickshaw, tea shop, kolam motifs, and palm trees"
      />
      <figcaption>
        <span className="transit-illustration__badge">TAMIL NADU TRANSIT</span>
        <span>Bus, auto &amp; local stop guide</span>
      </figcaption>
    </figure>
  )
}

function WelcomeSection() {
  return (
    <section className="welcome-section" aria-labelledby="welcome-title">
      <div className="welcome-copy">
        <div>
          <h1 id="welcome-title">
            Welcome to <span>NalVazhi</span>
          </h1>
          <p className="welcome-copy__tagline">
            A smarter, safer and more accessible journey for everyone.
          </p>
        </div>
        <JourneyPlanner />
      </div>
      <TransitIllustration />
    </section>
  )
}

function SampleRouteCard() {
  return (
    <div className="sample-route" aria-label="Illustrative sample bus route, not live data">
      <div className="sample-route__top">
        <div className="sample-route__labels">
          <span className="route-badge">SAMPLE · 527S</span>
          <span className="eyebrow">ORDINARY BUS</span>
        </div>
        <Icon className="sample-route__bus">{'directions_bus'}</Icon>
      </div>
      <div className="sample-route__arrival">
        <p>Arrives at T. Nagar Bus Stand</p>
        <div className="sample-route__pills">
          <span>About 10 min · sample</span>
          <span>Illustrative route</span>
        </div>
      </div>
      <div className="route-stops" aria-label="Sample route stops">
        <div><span className="route-stops__dot route-stops__dot--start" />Koyambedu CMBT</div>
        <div><span className="route-stops__dot route-stops__dot--middle" />Vadapalani Bus Stop</div>
        <div><span className="route-stops__dot route-stops__dot--end" />T. Nagar Bus Stand</div>
      </div>
    </div>
  )
}

function JourneyFeature() {
  return (
    <article className="feature-card feature-card--journey" id="plan-journey" aria-labelledby="journey-title">
      <div className="feature-card__content">
        <h2 id="journey-title">Plan Your Journey</h2>
        <SampleRouteCard />
        <p>
          Explore stop-by-stop route information, timetables, and clear options between any two stands.
          Sample route details and timings are for illustration only.
        </p>
      </div>
      <footer className="feature-card__footer">
        <a className="button button--yellow" href="#journey-form">
          Plan a route <Icon>{'arrow_forward'}</Icon>
        </a>
      </footer>
    </article>
  )
}

function SeniorFeature() {
  return (
    <article className="feature-card feature-card--senior" id="senior-citizens" aria-labelledby="senior-title">
      <div className="feature-card__content">
        <h2 id="senior-title">Senior Citizens</h2>
        <div className="senior-pass">
          <div className="senior-pass__top">
            <span className="pass-badge">PRIORITY PASS</span>
            <Icon>{'elderly'}</Icon>
          </div>
          <div className="senior-pass__details">
            <div>
              <strong>Step-Free Boarding</strong>
              <span>Bay 4 · Sheltered Seat</span>
            </div>
            <span className="qr-placeholder" aria-hidden="true">
              <Icon>{'qr_code_2'}</Icon>
            </span>
          </div>
          <div className="senior-pass__bottom">
            <span>LOW-FLOOR</span>
            <strong>Priority Seating</strong>
          </div>
        </div>
        <p>
          Find senior-friendly routes with priority seating, sheltered bays, and clear large-print stop lists.
        </p>
      </div>
      <footer className="feature-card__footer">
        <a className="text-link" href="#senior-citizens">
          Senior support guide <Icon>{'arrow_forward'}</Icon>
        </a>
      </footer>
    </article>
  )
}

function AccessibilityFeature() {
  return (
    <article
      className="feature-card feature-card--accessibility"
      id="accessibility-reports"
      aria-labelledby="accessibility-title"
    >
      <div className="feature-card__content">
        <h2 id="accessibility-title">Accessibility Reports</h2>
        <div className="readiness-card">
          <strong>Check stop readiness</strong>
          <ul>
            <li><Icon>{'accessible'}</Icon><span>Ramp</span></li>
            <li><Icon>{'hearing'}</Icon><span>Audio</span></li>
            <li><Icon>{'lightbulb'}</Icon><span>Lighting</span></li>
          </ul>
        </div>
        <figure className="commuter-illustration">
          <img
            src="/accessibility-commuter.png"
            alt="Smiling Tamil Nadu bus commuter holding a transit pass"
            loading="lazy"
          />
        </figure>
      </div>
      <footer className="feature-card__footer">
        <a className="button button--red" href="#accessibility-reports">
          View access reports <Icon>{'arrow_forward'}</Icon>
        </a>
      </footer>
    </article>
  )
}

function FeatureSection() {
  return (
    <section className="feature-section" aria-label="NalVazhi travel features">
      <JourneyFeature />
      <SeniorFeature />
      <AccessibilityFeature />
    </section>
  )
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <Brand footer />
        <nav className="footer-nav" aria-label="Footer navigation">
          {navigationLinks.map((link) => (
            <a href={link.href} key={link.href}>{link.label}</a>
          ))}
        </nav>
      </div>
    </footer>
  )
}

function App() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
  const isJourneyPlanner = pathname === '/plan-journey'
  const currentPage = isJourneyPlanner ? 'Plan Journey' : 'Home'
  const [currentUser, setCurrentUser] = useState(null)
  const [sessionCheckFailed, setSessionCheckFailed] = useState(false)
  const [logoutFailed, setLogoutFailed] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  useEffect(() => {
    if (pathname !== '/' && !isJourneyPlanner) {
      return undefined
    }

    let active = true

    async function restoreSession() {
      try {
        const response = await fetch(`${API_BASE_URL}/users/me`, {
          credentials: 'include',
        })

        if (response.status === 401) {
          if (active) {
            setCurrentUser(null)
            setSessionCheckFailed(false)
          }
          return
        }
        if (!response.ok) {
          throw new Error(`Session check failed with HTTP ${response.status}.`)
        }

        const user = await response.json()
        if (active) {
          setCurrentUser(user)
          setSessionCheckFailed(false)
        }
      } catch {
        if (active) {
          setCurrentUser(null)
          setSessionCheckFailed(true)
        }
      }
    }

    restoreSession()
    return () => {
      active = false
    }
  }, [isJourneyPlanner, pathname])

  async function handleLogout() {
    if (isLoggingOut) {
      return
    }

    setIsLoggingOut(true)
    setLogoutFailed(false)
    try {
      const response = await fetch(`${API_BASE_URL}/users/logout`, {
        method: 'POST',
        credentials: 'include',
      })
      if (!response.ok) {
        throw new Error(`Logout failed with HTTP ${response.status}.`)
      }

      setCurrentUser(null)
      setSessionCheckFailed(false)
    } catch {
      setLogoutFailed(true)
    } finally {
      setIsLoggingOut(false)
    }
  }

  if (pathname === '/login') {
    return <LoginPage />
  }

  if (pathname === '/register') {
    return <RegisterPage />
  }

  return (
    <div className="app-shell">
      <SiteHeader
        currentUser={currentUser}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
        currentPage={currentPage}
      />
      {sessionCheckFailed && (
        <p className="session-check-error" role="status">
          Could not verify your sign-in session. The home page is still available.
        </p>
      )}
      {logoutFailed && (
        <p className="logout-error" role="alert">
          Could not sign out. Please try again.
        </p>
      )}
      <main id={isJourneyPlanner ? 'plan-journey' : 'home'}>
        {isJourneyPlanner ? (
          <PlanJourneyPage />
        ) : (
          <div className="page-container">
            <WelcomeSection />
            <FeatureSection />
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}

export default App
