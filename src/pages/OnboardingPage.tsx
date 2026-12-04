import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

const computerScienceDegree = 'BS Computer Science'
const informationTechnologyDegree = 'BS Information Technology'

function isStandardDegree(value: string) {
  return value === computerScienceDegree || value === informationTechnologyDegree
}

function metadataName(user: ReturnType<typeof useAuth>['user']) {
  const metadata = user?.user_metadata
  if (typeof metadata?.full_name === 'string') return metadata.full_name
  if (typeof metadata?.name === 'string') return metadata.name
  return ''
}

export function OnboardingPage() {
  const { user, profile, completeOnboarding } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [fullName, setFullName] = useState(profile?.display_name ?? metadataName(user))
  const [university, setUniversity] = useState(profile?.university ?? '')
  const [degreeSelection, setDegreeSelection] = useState(() => {
    const currentDegree = profile?.degree_program ?? ''
    if (isStandardDegree(currentDegree)) return currentDegree
    return currentDegree ? 'other' : ''
  })
  const [otherDegreeProgram, setOtherDegreeProgram] = useState(() => {
    const currentDegree = profile?.degree_program ?? ''
    return isStandardDegree(currentDegree) ? '' : currentDegree
  })
  const [currentSemesterNumber, setCurrentSemesterNumber] = useState(
    profile?.current_semester_number?.toString() ?? '',
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const degreeProgram = degreeSelection === 'other' ? otherDegreeProgram.trim() : degreeSelection

  function validateStep(currentStep: number) {
    if (currentStep === 0 && !fullName.trim()) return 'Enter your full name.'
    if (currentStep === 0 && fullName.trim().length > 100) return 'Your name must be 100 characters or fewer.'
    if (currentStep === 1 && !university.trim()) return 'Enter your university.'
    if (currentStep === 1 && university.trim().length > 200) return 'University must be 200 characters or fewer.'
    if (currentStep === 1 && !degreeSelection) return 'Choose your degree program.'
    if (currentStep === 1 && !degreeProgram) return 'Enter your degree program.'
    if (currentStep === 1 && degreeProgram.length > 100) return 'Degree program must be 100 characters or fewer.'
    if (currentStep === 1) {
      const semesterNumber = Number(currentSemesterNumber)
      if (!Number.isInteger(semesterNumber) || semesterNumber < 1) {
        return 'Enter a positive whole number for your current semester.'
      }
    }
    return null
  }

  function moveToNextStep() {
    const validationError = validateStep(step)
    if (validationError) {
      setError(validationError)
      return
    }
    setError('')
    setStep((currentStep) => Math.min(currentStep + 1, 2))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step < 2) {
      moveToNextStep()
      return
    }

    const nameError = validateStep(0)
    const academicError = validateStep(1)
    if (nameError || academicError) {
      setError(nameError ?? academicError ?? 'Review the required profile fields.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const result = await completeOnboarding({
        display_name: fullName.trim(),
        university: university.trim(),
        degree_program: degreeProgram,
        current_semester_number: Number(currentSemesterNumber),
      })
      if (result.error) {
        setError(result.error)
        return
      }
      navigate('/dashboard', { replace: true })
    } catch (submitError: unknown) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Unable to save your profile. Please retry.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="onboarding-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">New account setup</p>
          <h1>Set up your profile</h1>
        </div>
      </header>
      <ol className="onboarding-progress" aria-label="Profile setup progress">
        {['Your details', 'Academic details', 'Review'].map((label, index) => (
          <li key={label} aria-current={step === index ? 'step' : undefined}>
            <span className="onboarding-step-number">{index + 1}</span>
            <span>{label}</span>
          </li>
        ))}
      </ol>
      <p className="muted onboarding-step-count" aria-live="polite">Step {step + 1} of 3</p>
      <section className="form-panel onboarding-panel">
        <form onSubmit={submit}>
          {step === 0 && (
            <div className="onboarding-step-content">
              <h2>Your details</h2>
              <p className="muted">Your email comes from your signed-in Supabase account.</p>
              <label>
                Signed-in email
                <input value={user?.email ?? ''} readOnly aria-readonly="true" />
              </label>
              <label>
                Full name
                <input
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  maxLength={100}
                  required
                />
              </label>
            </div>
          )}
          {step === 1 && (
            <div className="onboarding-step-content">
              <h2>Academic details</h2>
              <label>
                University
                <input
                  autoComplete="organization"
                  value={university}
                  onChange={(event) => setUniversity(event.target.value)}
                  maxLength={200}
                  required
                />
              </label>
              <label>
                Degree program
                <select
                  value={degreeSelection}
                  onChange={(event) => setDegreeSelection(event.target.value)}
                  required
                >
                  <option value="">Choose a program</option>
                  <option value={computerScienceDegree}>{computerScienceDegree}</option>
                  <option value={informationTechnologyDegree}>{informationTechnologyDegree}</option>
                  <option value="other">Other</option>
                </select>
              </label>
              {degreeSelection === 'other' && (
                <label>
                  Enter your degree program
                  <input
                    value={otherDegreeProgram}
                    onChange={(event) => setOtherDegreeProgram(event.target.value)}
                    maxLength={100}
                    required
                  />
                </label>
              )}
              <label>
                Current semester number
                <input
                  inputMode="numeric"
                  type="number"
                  min="1"
                  step="1"
                  value={currentSemesterNumber}
                  onChange={(event) => setCurrentSemesterNumber(event.target.value)}
                  required
                />
              </label>
            </div>
          )}
          {step === 2 && (
            <div className="onboarding-step-content">
              <h2>Review your profile</h2>
              <p className="muted">Confirm these details before saving them to your profile.</p>
              <dl className="onboarding-summary">
                <dt>Full name</dt><dd>{fullName.trim()}</dd>
                <dt>Email</dt><dd>{user?.email ?? 'Unavailable'}</dd>
                <dt>University</dt><dd>{university.trim()}</dd>
                <dt>Degree program</dt><dd>{degreeProgram}</dd>
                <dt>Current semester</dt><dd>{currentSemesterNumber}</dd>
              </dl>
            </div>
          )}
          {error && <div className="alert error" role="alert">{error}</div>}
          <div className="onboarding-actions">
            {step > 0 && (
              <button
                className="secondary-button"
                type="button"
                disabled={saving}
                onClick={() => {
                  setError('')
                  setStep((currentStep) => currentStep - 1)
                }}
              >
                Back
              </button>
            )}
            {step < 2 ? (
              <button className="primary-button" type="button" onClick={moveToNextStep}>
                Continue
              </button>
            ) : (
              <button className="primary-button" type="submit" disabled={saving}>
                {saving ? 'Saving profile…' : 'Complete setup'}
              </button>
            )}
          </div>
        </form>
      </section>
    </main>
  )
}
