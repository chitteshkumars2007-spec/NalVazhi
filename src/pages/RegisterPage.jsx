import { useRef, useState } from 'react'
import AuthLayout, { AuthField } from '../components/AuthLayout.jsx'
import { API_BASE_URL } from '../utils/api.js'
import { isValidEmail } from '../utils/authValidation.js'

function hideSubmittedPasswords(message, passwords) {
  return passwords.reduce(
    (safeMessage, password) => password ? safeMessage.split(password).join('[hidden]') : safeMessage,
    message,
  )
}

export default function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [confirmationVisible, setConfirmationVisible] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [invalidField, setInvalidField] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const nameRef = useRef(null)
  const emailRef = useRef(null)
  const passwordRef = useRef(null)
  const confirmationRef = useRef(null)
  const submissionInProgress = useRef(false)

  function clearFeedback() {
    setError('')
    setNotice('')
    setInvalidField('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submissionInProgress.current) {
      return
    }

    setError('')
    setNotice('')
    setInvalidField('')

    if (!name.trim()) {
      setError('Please enter your full name.')
      setInvalidField('name')
      nameRef.current?.focus()
      return
    }

    if (!isValidEmail(email.trim())) {
      setError('Please enter a valid email address.')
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

    if (password !== confirmation) {
      setError('Passwords do not match. Please re-enter your confirmation password.')
      setInvalidField('confirmation')
      confirmationRef.current?.focus()
      return
    }

    submissionInProgress.current = true
    setIsSubmitting(true)

    try {
      const response = await fetch(`${API_BASE_URL}/users/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: name.trim(),
          email: email.trim(),
          password,
          confirm_password: confirmation,
        }),
      })

      if (response.status === 201) {
        let signInResponse
        try {
          signInResponse = await fetch(`${API_BASE_URL}/users/login`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: email.trim(),
              password,
              remember_me: false,
            }),
          })
        } catch {
          setError('Your account was created, but automatic sign-in could not reach the sign-in service. Please sign in manually.')
          setPassword('')
          setConfirmation('')
          return
        }

        if (signInResponse.status !== 200) {
          setError('Your account was created, but automatic sign-in failed. Please sign in manually.')
          setPassword('')
          setConfirmation('')
          return
        }

        window.location.href = '/'
        return
      }

      let responseBody = null
      try {
        responseBody = await response.json()
      } catch {
        responseBody = null
      }

      if (response.status === 409) {
        setError('An account with this email already exists. Try a different email address.')
      } else if (response.status === 422) {
        const messages = Array.isArray(responseBody?.detail)
          ? responseBody.detail
            .map((item) => item?.msg)
            .filter((message) => typeof message === 'string')
          : []
        const safeMessages = messages.map((message) =>
          hideSubmittedPasswords(message, [password, confirmation]),
        )
        setError(safeMessages.join(' ') || 'Please check the information you entered and try again.')
      } else if (response.status >= 500) {
        setError('The registration service is temporarily unavailable. Please try again later.')
      } else {
        setError(`Registration could not be completed (HTTP ${response.status}). Please try again.`)
      }
    } catch {
      setError('Could not reach the registration service. Check that the FastAPI server is running and try again.')
    } finally {
      submissionInProgress.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout mode="register">
      <div className="auth-card__heading">
        <h2>Create your account</h2>
        <p>Start planning smarter, accessible journeys across Tamil Nadu.</p>
      </div>

      {error && <p className="auth-message auth-message--error" role="alert">{error}</p>}
      {notice && <p className="auth-message auth-message--notice" role="status">{notice}</p>}

      <form className="auth-form" noValidate onSubmit={handleSubmit} aria-busy={isSubmitting}>
        <AuthField
          id="reg-name"
          label="Full Name"
          icon="person"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            clearFeedback()
          }}
          placeholder="e.g. Karthik Subramanian"
          autoComplete="name"
          invalid={invalidField === 'name'}
          inputRef={nameRef}
        />
        <AuthField
          id="reg-email"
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
          id="reg-password"
          label="Password"
          icon="lock"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            clearFeedback()
          }}
          placeholder="Create a password (min. 6 characters)"
          autoComplete="new-password"
          invalid={invalidField === 'password'}
          inputRef={passwordRef}
          visible={passwordVisible}
          onToggleVisibility={() => setPasswordVisible((visible) => !visible)}
        />
        <AuthField
          id="reg-confirm"
          label="Confirm Password"
          icon="lock_reset"
          value={confirmation}
          onChange={(event) => {
            setConfirmation(event.target.value)
            clearFeedback()
          }}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          invalid={invalidField === 'confirmation'}
          inputRef={confirmationRef}
          visible={confirmationVisible}
          visibilityLabel="Show confirm password"
          onToggleVisibility={() => setConfirmationVisible((visible) => !visible)}
        />

        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          <span className="material-symbols-outlined" aria-hidden="true">
            {isSubmitting ? 'hourglass_top' : 'person_add'}
          </span>
          {isSubmitting ? 'Creating account…' : 'Create Account'}
        </button>
      </form>
    </AuthLayout>
  )
}
