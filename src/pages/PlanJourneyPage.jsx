import { useEffect, useState } from 'react'
import './PlanJourneyPage.css'

const transportModes = [
  { name: 'Bus', icon: 'directions_bus' },
  { name: 'Metro', icon: 'subway' },
  { name: 'Train', icon: 'train' },
]

function getLocalDate() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

function Icon({ children, className = '' }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden="true">
      {children}
    </span>
  )
}

function RoutePlaceholder({ icon, messageIcon, title, tone, children }) {
  return (
    <article className="route-placeholder">
      <header className="route-placeholder__header">
        <div className="route-placeholder__title">
          <span className={`route-placeholder__icon route-placeholder__icon--${tone}`}>
            <Icon>{icon}</Icon>
          </span>
          <h3>{title}</h3>
        </div>
        <span className={`route-placeholder__status route-placeholder__status--${tone}`}>
          Awaiting search
        </span>
      </header>
      <div className="route-placeholder__message">
        <Icon>{messageIcon}</Icon>
        <p>{children}</p>
      </div>
    </article>
  )
}

export default function PlanJourneyPage() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [travelDate, setTravelDate] = useState(getLocalDate)
  const [departureTime, setDepartureTime] = useState('09:00')
  const [modes, setModes] = useState(['Bus', 'Metro'])
  const [budget, setBudget] = useState('')
  const [fewerTransfers, setFewerTransfers] = useState(false)
  const [lessWalking, setLessWalking] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [feedbackType, setFeedbackType] = useState('')
  const [invalidField, setInvalidField] = useState('')

  useEffect(() => {
    document.title = 'Plan Journey — NalVazhi'
  }, [])

  function clearFeedback() {
    setFeedback('')
    setFeedbackType('')
    setInvalidField('')
  }

  function swapLocations() {
    setFrom(to)
    setTo(from)
    clearFeedback()
  }

  function toggleMode(mode) {
    setModes((selectedModes) => (
      selectedModes.includes(mode)
        ? selectedModes.filter((selectedMode) => selectedMode !== mode)
        : [...selectedModes, mode]
    ))
    clearFeedback()
  }

  function handleSubmit(event) {
    event.preventDefault()
    clearFeedback()

    if (!from.trim()) {
      setFeedback('Please enter a starting location.')
      setFeedbackType('error')
      setInvalidField('from')
      return
    }

    if (!to.trim()) {
      setFeedback('Please enter a destination.')
      setFeedbackType('error')
      setInvalidField('to')
      return
    }

    if (!travelDate) {
      setFeedback('Please choose a travel date.')
      setFeedbackType('error')
      setInvalidField('date')
      return
    }

    if (!departureTime) {
      setFeedback('Please choose a departure time.')
      setFeedbackType('error')
      setInvalidField('time')
      return
    }

    if (budget !== '' && (!Number.isFinite(Number(budget)) || Number(budget) < 0)) {
      setFeedback('Enter a non-negative travel budget, or leave it blank.')
      setFeedbackType('error')
      setInvalidField('budget')
      return
    }

    setFeedback(
      'Your preferences look good. Live route search is not connected yet, so no route results are available.',
    )
    setFeedbackType('success')
  }

  return (
    <div className="journey-page">
      <section className="journey-page__hero" aria-labelledby="journey-page-title">
        <div className="journey-page__hero-copy">
          <h1 id="journey-page-title">
            Plan Your Journey, the <span>Smarter Way</span>
          </h1>
          <p>
            Find convenient public transport journeys across city buses, metro lines, and
            suburban rail tailored to your schedule, budget, and comfort.
          </p>
        </div>
        <div className="journey-page__image">
          <img
            src="/nalvazhi-auth-transit.png"
            alt="Illustration of Tamil Nadu public transport with a yellow and red bus, metro train, and commuters"
          />
        </div>
      </section>

      <section className="journey-page__form-section" aria-label="Journey preferences">
        <form className="planner-form" onSubmit={handleSubmit} noValidate>
          <div className="planner-form__locations">
            <label className="planner-field" htmlFor="planner-from">
              <span className="planner-field__label">Starting location</span>
              <span className="planner-field__control">
                <Icon className="planner-field__icon">{'trip_origin'}</Icon>
                <input
                  id="planner-from"
                  type="text"
                  placeholder="Enter bus stand, metro station, or area"
                  value={from}
                  onChange={(event) => {
                    setFrom(event.target.value)
                    clearFeedback()
                  }}
                  aria-invalid={invalidField === 'from' || undefined}
                />
              </span>
            </label>

            <div className="planner-form__swap">
              <button
                className="planner-swap"
                type="button"
                aria-label="Swap starting location and destination"
                onClick={swapLocations}
              >
                <Icon>{'swap_horiz'}</Icon>
              </button>
            </div>

            <label className="planner-field" htmlFor="planner-to">
              <span className="planner-field__label">Destination</span>
              <span className="planner-field__control">
                <Icon className="planner-field__icon">{'location_on'}</Icon>
                <input
                  id="planner-to"
                  type="text"
                  placeholder="Enter destination stop or landmark"
                  value={to}
                  onChange={(event) => {
                    setTo(event.target.value)
                    clearFeedback()
                  }}
                  aria-invalid={invalidField === 'to' || undefined}
                />
              </span>
            </label>
          </div>

          <div className="planner-form__schedule">
            <label className="planner-field" htmlFor="planner-date">
              <span className="planner-field__label">Travel date</span>
              <span className="planner-field__control">
                <Icon className="planner-field__icon">{'calendar_today'}</Icon>
                <input
                  id="planner-date"
                  type="date"
                  value={travelDate}
                  onChange={(event) => {
                    setTravelDate(event.target.value)
                    clearFeedback()
                  }}
                  aria-invalid={invalidField === 'date' || undefined}
                />
              </span>
            </label>

            <label className="planner-field" htmlFor="planner-time">
              <span className="planner-field__label">Departure time</span>
              <span className="planner-field__control">
                <Icon className="planner-field__icon">{'schedule'}</Icon>
                <input
                  id="planner-time"
                  type="time"
                  value={departureTime}
                  onChange={(event) => {
                    setDepartureTime(event.target.value)
                    clearFeedback()
                  }}
                  aria-invalid={invalidField === 'time' || undefined}
                />
              </span>
            </label>

            <fieldset className="planner-modes">
              <legend className="planner-field__label">Transport mode preferences</legend>
              <div className="planner-modes__options">
                {transportModes.map(({ name, icon }) => (
                  <label className="planner-mode" key={name}>
                    <input
                      type="checkbox"
                      checked={modes.includes(name)}
                      onChange={() => toggleMode(name)}
                    />
                    <span className="planner-mode__button">
                      <Icon>{icon}</Icon>
                      {name}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="planner-form__preferences">
            <label className="planner-field" htmlFor="planner-budget">
              <span className="planner-field__label">Maximum travel budget (₹)</span>
              <span className="planner-field__control planner-field__control--budget">
                <span className="planner-budget-symbol" aria-hidden="true">₹</span>
                <input
                  id="planner-budget"
                  type="number"
                  min="0"
                  step="10"
                  placeholder="Optional (e.g. 100)"
                  value={budget}
                  onChange={(event) => {
                    setBudget(event.target.value)
                    clearFeedback()
                  }}
                  aria-invalid={invalidField === 'budget' || undefined}
                />
              </span>
            </label>

            <div className="planner-toggles">
              <label className="planner-toggle">
                <span>
                  <Icon>{'alt_route'}</Icon>
                  Prefer fewer transfers
                </span>
                <input
                  type="checkbox"
                  checked={fewerTransfers}
                  onChange={(event) => {
                    setFewerTransfers(event.target.checked)
                    clearFeedback()
                  }}
                />
              </label>
              <label className="planner-toggle">
                <span>
                  <Icon>{'elderly'}</Icon>
                  Prefer less walking
                </span>
                <input
                  type="checkbox"
                  checked={lessWalking}
                  onChange={(event) => {
                    setLessWalking(event.target.checked)
                    clearFeedback()
                  }}
                />
              </label>
            </div>
          </div>

          <div className="planner-form__actions">
            <p>
              Senior-friendly journeys prioritize minimal walking and step-free boarding stops.
            </p>
            <button className="planner-submit" type="submit">
              <Icon>{'search'}</Icon>
              Find Routes
            </button>
          </div>

          {feedback && (
            <div
              className={`planner-feedback planner-feedback--${feedbackType}`}
              role={feedbackType === 'error' ? 'alert' : 'status'}
              aria-live="polite"
            >
              <Icon>{'info'}</Icon>
              <p>{feedback}</p>
            </div>
          )}
        </form>
      </section>

      <section className="journey-results" aria-labelledby="journey-results-title">
        <div className="journey-results__heading">
          <h2 id="journey-results-title">Journey Results</h2>
          <p>
            Your route options will appear below once you enter your locations and select Find Routes.
          </p>
        </div>
        <div className="journey-results__grid">
          <RoutePlaceholder icon="savings" messageIcon="route" title="Cheapest route" tone="yellow">
            Lowest-fare bus, metro, or rail combination within your budget will load here.
          </RoutePlaceholder>
          <RoutePlaceholder icon="bolt" messageIcon="schedule" title="Fastest route" tone="red">
            Quickest door-to-door transit option based on your departure time will load here.
          </RoutePlaceholder>
          <RoutePlaceholder icon="accessible" messageIcon="elderly" title="Most comfortable route" tone="yellow">
            Fewer transfers, minimal walking, and accessible boarding stops will load here.
          </RoutePlaceholder>
        </div>
      </section>
    </div>
  )
}
