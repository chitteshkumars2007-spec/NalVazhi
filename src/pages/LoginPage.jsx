import { useRef, useState } from 'react'
import AuthLayout, { AuthField } from '../components/AuthLayout.jsx'
import { API_BASE_URL } from '../utils/api.js'
import { isValidEmail } from '../utils/authValidation.js'

function hidePassword(message, password) {
  return password ? message.split(password).join('[hidden]') : message
}

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [invalidField, setInvalidField] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const emailRef = useRef(null)
  const passwordRef = useRef(null)
  const submissionInProgress = useRef(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (submissionInProgress.current) {
      return
    }

    setError('')
    setInvalidField('')

    if (!isValidEmail(email.trim())) {
      setError('Please enter a valid email address to sign in.')
      setInvalidField('email')
      emailRef.current?.focus()
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      setInvalidField('password')
      passwordRef.current?.focus()
      return
    }

    submissionInProgress.current = true
    setIsSubmitting(true)

    try {
      const response = await fetch(`${API_BASE_URL}/users/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          remember_me: rememberMe,
        }),
      })

      if (response.status === 200) {
        window.location.href = '/'
        return
      }

      if (response.status === 401) {
        setError('The email or password is incorrect.')
      } else if (response.status === 422) {
        let responseBody = null
        try {
          responseBody = await response.json()
        } catch {
          responseBody = null
        }
        const messages = Array.isArray(responseBody?.detail)
          ? responseBody.detail
            .map((item) => item?.msg)
            .filter((message) => typeof message === 'string')
          : []
        const safeMessages = messages.map((message) => hidePassword(message, password))
        setError(safeMessages.join(' ') || 'Please check the information you entered and try again.')
      } else if (response.status >= 500) {
        setError('The sign-in service is temporarily unavailable. Please try again later.')
      } else {
        setError(`Sign-in could not be completed (HTTP ${response.status}). Please try again.`)
      }
    } catch {
      setError('Could not reach the sign-in service. Check that the FastAPI server is running and try again.')
    } finally {
      submissionInProgress.current = false
      setIsSubmitting(false)
    }
  }

  function clearFeedback() {
    setError('')
    setInvalidField('')
  }

  return (
    <AuthLayout mode="login">
      <div className="auth-card__heading">
        <h2>Sign in to your account</h2>
        <p>Enter your email and password to continue.</p>
      </div>

      {error && <p className="auth-message auth-message--error" role="alert">{error}</p>}

      <form className="auth-form" noValidate onSubmit={handleSubmit} aria-busy={isSubmitting}>
        <AuthField
          id="login-email"
          label="Email Address"
          icon="mail"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            clearFeedback()
          }}
          placeholder="commuter@nalvazhi.in"
          autoComplete="email"
          inputMode="email"
          invalid={invalidField === 'email'}
          inputRef={emailRef}
        />
        <AuthField
          id="login-password"
          label="Password"
          icon="lock"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            clearFeedback()
          }}
          placeholder="Enter your password"
          autoComplete="current-password"
          invalid={invalidField === 'password'}
          inputRef={passwordRef}
          visible={passwordVisible}
          onToggleVisibility={() => setPasswordVisible((visible) => !visible)}
        />

        <div className="auth-form__options">
          <label className="auth-checkbox">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
            />
            <span>Remember Me</span>
          </label>
          <a className="auth-forgot-link" href="#forgot-password">Forgot Password?</a>
        </div>

        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          <span className="material-symbols-outlined" aria-hidden="true">
            {isSubmitting ? 'hourglass_top' : 'login'}
          </span>
          {isSubmitting ? 'Signing in…' : 'Login'}
        </button>
      </form>
    </AuthLayout>
  )
}
