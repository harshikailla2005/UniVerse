import { ChangeEvent, FormEvent, useState } from 'react'
import Dashboard from './UniverseWorkspace'
import LandingPage from './CollapsibleLanding'

export type Role = 'student' | 'teacher' | 'admin'
export type ApiUser = { id: number; name: string; email: string; department: string; code: string; role: Role }
type GoogleProfile = { credential: string; email: string; firstName: string; lastName: string }
type StudentDetails = { firstName: string; lastName: string; department: string; enrollmentYear: string }

declare global { interface Window { google?: any } }

const loadGoogleIdentityServices = () => new Promise<void>((resolve, reject) => {
  if (window.google?.accounts?.id) return resolve()
  const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]')
  if (existing) { existing.addEventListener('load', () => resolve(), { once: true }); existing.addEventListener('error', () => reject(new Error('Google Identity Services could not load.')), { once: true }); return }
  const script = document.createElement('script')
  script.src = 'https://accounts.google.com/gsi/client'; script.async = true; script.defer = true
  script.onload = () => resolve(); script.onerror = () => reject(new Error('Google Identity Services could not load.'))
  document.head.appendChild(script)
})

const readApiResponse = async <T,>(response: Response): Promise<T> => {
  const raw = await response.text()
  if (!raw.trim()) throw new Error(`UniVerse API returned an empty response (${response.status}). Start npm run api and try again.`)
  try { return JSON.parse(raw) as T } catch { throw new Error('UniVerse API returned invalid JSON. Restart npm run api and check the backend terminal.') }
}

const features = [
  { icon: '⌁', title: 'Everything, one space', text: 'Classes, campus life, and your people — all in sync.' },
  { icon: '◉', title: 'Stay in the know', text: 'Smart nudges for deadlines, events, and the good stuff.' },
  { icon: '✦', title: 'Made for your flow', text: 'A calmer way to navigate your most important days.' },
]

function Landing({ onLogin }: { onLogin: (role: Role) => void }) {
  const [activeFeature, setActiveFeature] = useState(0)
  return <main className="landing-page"><div className="landing-noise" /><nav className="landing-nav"><div className="brand"><span className="brand-mark">U</span><span>UniVerse</span></div><div className="landing-links"><a href="#features">Features</a><a href="#campus">Campus life</a><a href="#about">Why UniVerse</a></div><button className="nav-login" onClick={() => onLogin('student')}>Log in <span>↗</span></button></nav><section className="landing-hero"><div className="landing-copy"><p className="eyebrow"><span className="eyebrow-dot" /> The campus operating system</p><h1>Make your<br /><em>next move.</em></h1><p className="landing-lede">Your classes, people, plans, and possibilities —<br />finally in one place.</p><div className="landing-actions"><button className="landing-primary" onClick={() => onLogin('student')}>Enter as a student <span>→</span></button><button className="landing-secondary" onClick={() => onLogin('teacher')}>Teacher access <span>↗</span></button></div><div className="social-proof"><div className="avatar-stack"><span>AS</span><span>IG</span><span>RM</span><b>+</b></div><p><strong>12k+</strong> students already<br />finding their flow</p></div></div><div className="landing-visual" aria-hidden="true"><div className="visual-glow" /><div className="visual-grid" /><div className="visual-orbit orbit-a" /><div className="visual-orbit orbit-b" /><div className="visual-core"><span>U</span></div><div className="visual-card card-schedule"><small>NEXT UP</small><strong>Design studio</strong><span>11:30 · Studio 2</span></div><div className="visual-card card-stats"><span className="stat-ring">92%</span><small>Showing up<br />looks good on you.</small></div><span className="visual-spark spark-a">✦</span><span className="visual-spark spark-b">✧</span></div></section><section className="landing-marquee"><span>CLASSES</span><i>✦</i><span>COMMUNITY</span><i>✦</i><span>COLLABORATION</span><i>✦</i><span>YOUR FLOW</span><i>✦</i><span>CLASSES</span></section><section className="landing-features" id="features"><div className="feature-heading"><p className="eyebrow">BUILT AROUND YOU</p><h2>Less admin.<br /><em>More main character.</em></h2></div><div className="feature-tabs">{features.map((feature, index) => <button className={activeFeature === index ? 'active' : ''} onClick={() => setActiveFeature(index)} key={feature.title}><span>{feature.icon}</span><div><strong>{feature.title}</strong><small>{feature.text}</small></div><b>0{index + 1}</b></button>)}</div></section><footer className="landing-footer"><span>UniVerse © 2026</span><span>Where campus meets convenience.</span><button onClick={() => onLogin('student')}>Get started →</button></footer></main>
}

function App() {
  const [role, setRole] = useState<Role>('student')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [submitted, setSubmitted] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)
  const [sessionUser, setSessionUser] = useState<ApiUser | null>(null)
  const [loginError, setLoginError] = useState('')
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [email, setEmail] = useState('')
  const [showLogin, setShowLogin] = useState(false)
  const [googleProfile, setGoogleProfile] = useState<GoogleProfile | null>(null)
  const [studentDetails, setStudentDetails] = useState<StudentDetails>({ firstName: '', lastName: '', department: 'AIML', enrollmentYear: String(new Date().getFullYear()) })
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsLoggingIn(true); setLoginError('')
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role, email }) })
      const result = await readApiResponse<{ user?: ApiUser; message?: string }>(response)
      if (!response.ok) throw new Error(result.message || 'Unable to log in.')
      if (!result.user) throw new Error('The API did not return a user record.')
      setSessionUser(result.user); setSubmitted(true); setAuthenticated(true)
    } catch (error) { setLoginError(error instanceof TypeError ? 'Cannot reach UniVerse API. Start npm run api and make sure .env exists.' : error instanceof Error ? error.message : 'Could not connect to UniVerse API.') }
    finally { setIsLoggingIn(false) }
  }

  const finishGoogleLogin = async (credential: string) => {
    try {
      const response = await fetch('/api/auth/google', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role, credential }) })
      const result = await readApiResponse<{ user?: ApiUser; needsProfile?: boolean; profile?: GoogleProfile; message?: string }>(response)
      if (!response.ok) throw new Error(result.message || 'Google Login failed.')
      if (result.needsProfile && result.profile) {
        const profile = result.profile
        setGoogleProfile({ credential, email: profile.email, firstName: profile.firstName, lastName: profile.lastName })
        setStudentDetails(current => ({ ...current, firstName: profile.firstName || '', lastName: profile.lastName || '' }))
        return
      }
      if (!result.user) throw new Error('The API did not return a user record.')
      setSessionUser(result.user); setSubmitted(true); setAuthenticated(true)
    } catch (error) { setLoginError(error instanceof Error ? error.message : 'Google Login failed.') }
    finally { setIsLoggingIn(false) }
  }

  const registerGoogleStudent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!googleProfile) return
    setLoginError(''); setIsLoggingIn(true)
    try {
      const response = await fetch('/api/auth/google/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...studentDetails, credential: googleProfile.credential, email: googleProfile.email }) })
      const result = await readApiResponse<{ user?: ApiUser; message?: string }>(response)
      if (!response.ok) throw new Error(result.message || 'Could not create your student profile.')
      if (!result.user) throw new Error('The API did not return the newly created student record.')
      setSessionUser(result.user); setSubmitted(true); setAuthenticated(true); setGoogleProfile(null)
    } catch (error) { setLoginError(error instanceof Error ? error.message : 'Could not create your student profile.') }
    finally { setIsLoggingIn(false) }
  }

  const googleLogin = async () => {
    setLoginError('')
    if (!googleClientId) { setLoginError('Google Login is not configured yet. Add VITE_GOOGLE_CLIENT_ID to .env and restart Vite.'); return }
    setIsLoggingIn(true)
    try {
      await loadGoogleIdentityServices()
      window.google.accounts.id.initialize({ client_id: googleClientId, callback: (response: { credential: string }) => { void finishGoogleLogin(response.credential) } })
      window.google.accounts.id.prompt()
    } catch (error) { setIsLoggingIn(false); setLoginError(error instanceof Error ? error.message : 'Google Login could not start.') }
  }

  if (authenticated && sessionUser) return <Dashboard role={role} user={sessionUser} onLogout={() => { setAuthenticated(false); setSubmitted(false); setSessionUser(null) }} />
  if (!showLogin) return <LandingPage onLogin={(nextRole) => { setRole(nextRole); setShowLogin(true) }} />

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <nav className="top-nav">
          <button className="back-home" onClick={() => setShowLogin(false)}>← Home</button>
          <div className="brand"><span className="brand-mark">U</span><span>UniVerse</span></div>
          <span className="nav-caption">Campus, reimagined<span className="spark">✦</span></span>
        </nav>

        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> Welcome to your new campus HQ</p>
          <h1>Where campus<br /><em>meets convenience.</em></h1>
          <p className="hero-subtitle">The smarter, simpler way to do campus life.<br />Everything you need, right where you need it.</p>

          <div className="orbit-art" aria-hidden="true">
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <div className="planet" />
            <span className="float-star star-one">✦</span><span className="float-star star-two">✧</span>
            <span className="float-dot dot-one" /><span className="float-dot dot-two" />
          </div>

          <div className="feature-list">
            {features.map((feature) => <div className="feature" key={feature.title}><span className="feature-icon">{feature.icon}</span><div><h3>{feature.title}</h3><p>{feature.text}</p></div></div>)}
          </div>
        </div>
        <div className="hero-footer"><span>EST. 2024</span><span className="footer-line" /><span>BUILT FOR THE NEXT GEN</span></div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="mobile-brand brand"><span className="brand-mark">U</span><span>UniVerse</span></div>
          <div className="login-heading"><p className="welcome-label">GOOD TO SEE YOU</p><h2>{submitted ? 'You’re all set.' : 'Welcome back.'}</h2><p>{submitted ? `Demo sign-in ready for your ${role} workspace.` : 'Log in to pick up where you left off.'}</p></div>

          <div className="role-switch" role="tablist" aria-label="Choose account type">
            <button className={role === 'student' ? 'active' : ''} onClick={() => setRole('student')} role="tab" aria-selected={role === 'student'}><span>⌘</span> Student</button>
            <button className={role === 'teacher' ? 'active' : ''} onClick={() => setRole('teacher')} role="tab" aria-selected={role === 'teacher'}><span>♧</span> Teacher</button>
          </div>

          {googleProfile ? <StudentOnboarding profile={googleProfile} details={studentDetails} setDetails={setStudentDetails} onSubmit={registerGoogleStudent} busy={isLoggingIn} /> : !submitted ? <form onSubmit={submit}>
            <label htmlFor="email">{role === 'student' ? 'Student email' : role === 'admin' ? 'Admin email' : 'Teacher email'}</label>
            <div className="input-wrap"><span className="input-icon">✉</span><input id="email" type="email" placeholder={role === 'student' ? 'you@university.edu' : role === 'admin' ? 'admin@universe.edu' : 'name@university.edu'} value={email} onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)} required /></div>
            <div className="password-label"><label htmlFor="password">Password</label><button type="button" className="forgot" onClick={() => alert('Password reset link requested!')}>Forgot password?</button></div>
            <div className="input-wrap"><span className="input-icon">⌑</span><input id="password" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" minLength={4} required /><button type="button" className="show-password" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button></div>
            <label className="remember"><input type="checkbox" checked={remember} onChange={(e: ChangeEvent<HTMLInputElement>) => setRemember(e.target.checked)} /><span className="checkmark">✓</span> Keep me logged in</label>
            {loginError && <p className="login-error">{loginError}</p>}
            <button className="submit-button" type="submit" disabled={isLoggingIn}>{isLoggingIn ? 'Connecting...' : 'Log in'} {!isLoggingIn && <span>→</span>}</button>
          </form> : <div className="success-box"><span className="success-icon">✓</span><strong>Welcome to your {role} space</strong><p>This is a front-end demo. Your workspace will appear here after connecting the API.</p><button className="submit-button" onClick={() => setSubmitted(false)}>Back to login</button></div>}

          {!submitted && <>
            {role !== 'admin' && <><div className="divider"><span>OR CONTINUE WITH</span></div><div className="socials"><button type="button" className="google-login-button" onClick={googleLogin} disabled={isLoggingIn}>G <span>{isLoggingIn ? 'Connecting...' : 'Continue with Google'}</span></button></div></>}
            <button type="button" className="admin-login-button" onClick={() => { setRole('admin'); setLoginError('') }} aria-pressed={role === 'admin'}>
              <span>{role === 'admin' ? 'Admin access selected' : 'Log in as admin'}</span><b>→</b>
            </button>
            {role !== 'admin' && <p className="signup">New to UniVerse? <button onClick={() => alert('Sign up flow coming soon')}>Create an account <span>↗</span></button></p>}
          </>}
        </div>
        <p className="legal">By continuing, you agree to our <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</p>
      </section>
    </main>
  )
}

export default App

function StudentOnboarding({ profile, details, setDetails, onSubmit, busy }: { profile: GoogleProfile; details: StudentDetails; setDetails: (details: StudentDetails) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; busy: boolean }) {
  const update = (field: keyof StudentDetails, value: string) => setDetails({ ...details, [field]: value })
  return <form className="student-onboarding" onSubmit={onSubmit}>
    <div className="onboarding-heading"><span className="success-icon">✓</span><div><strong>Complete your student profile</strong><p>Google verified {profile.email}. Add your academic details to create your workspace.</p></div></div>
    <label htmlFor="onboarding-first-name">First name</label><input id="onboarding-first-name" value={details.firstName} onChange={event => update('firstName', event.target.value)} required />
    <label htmlFor="onboarding-last-name">Last name</label><input id="onboarding-last-name" value={details.lastName} onChange={event => update('lastName', event.target.value)} required />
    <label htmlFor="onboarding-department">Study branch</label><select id="onboarding-department" value={details.department} onChange={event => update('department', event.target.value)} required><option>AIML</option><option>Data Science</option><option>Civil Engineering</option><option>Computer Engineering</option><option>Information Technology</option><option>Mechanical Engineering</option><option>Automobile Engineering</option></select>
    <label htmlFor="onboarding-year">Enrollment year</label><input id="onboarding-year" type="number" min="2000" max="2100" value={details.enrollmentYear} onChange={event => update('enrollmentYear', event.target.value)} required />
    <button className="submit-button" type="submit" disabled={busy}>{busy ? 'Creating workspace...' : 'Create student workspace'} <span>→</span></button>
  </form>
}
