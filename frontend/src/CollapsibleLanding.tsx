import { useEffect, useState } from 'react'
import type { Role } from './App'

export default function CollapsibleLanding({ onLogin }: { onLogin: (role: Role) => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeFeature, setActiveFeature] = useState(0)
  const close = () => setMenuOpen(false)

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [])

  const features = [
    ['✦', 'Everything, one space', 'Classes, campus life, and your people — all in sync.'],
    ['◉', 'Stay in the know', 'Smart nudges for deadlines, events, and the good stuff.'],
    ['✧', 'Made for your flow', 'A calmer way to navigate your most important days.'],
  ]

  return <main className="landing-page">
    <div className="landing-noise" />
    <button className="landing-backdrop" data-open={menuOpen} aria-label="Close menu" onClick={close} />
    <nav className="landing-nav" aria-label="UniVerse navigation">
      <div className="brand"><span className="brand-mark">U</span><span>UniVerse</span></div>
      <button className="landing-menu-toggle" aria-expanded={menuOpen} aria-controls="landing-menu" onClick={() => setMenuOpen(!menuOpen)}><span aria-hidden="true">☰</span><span>Menu</span></button>
      <div id="landing-menu" className={`landing-links ${menuOpen ? 'open' : ''}`}>
        <div className="landing-menu-heading"><span className="eyebrow">UNIVERSE INFO</span><button className="landing-menu-close" onClick={close} aria-label="Close menu">×</button></div>
        <h2>Where campus meets convenience.</h2>
        <p className="landing-menu-intro">UniVerse brings your classes, people, plans, and possibilities into one calm campus workspace.</p>
        <div className="landing-menu-grid">
          <div><strong>For students</strong><span>Courses, schedules, attendance, grades, fees, assignments, advising, and campus events.</span></div>
          <div><strong>For faculty</strong><span>Branch rosters, materials, schedules, attendance, assignments, and student feedback.</span></div>
          <div><strong>For admins</strong><span>Create and manage branch-linked students, teachers, courses, and campus content.</span></div>
        </div>
        <div className="landing-menu-links"><a href="#features" onClick={close}>Explore features</a><a href="#campus" onClick={close}>Campus life</a><a href="#about" onClick={close}>Why UniVerse</a></div>
        <button className="landing-menu-cta" onClick={() => { close(); onLogin('student') }}>Get started <span>→</span></button>
      </div>
    </nav>
    <section className="landing-hero"><div className="landing-copy"><p className="eyebrow"><span className="eyebrow-dot" /> The campus operating system</p><h1>Own your<br /><em>campus life.</em></h1><p className="landing-lede">Your classes, people, plans, and possibilities —<br />finally in one place.</p><div className="landing-actions"><button className="landing-primary" onClick={() => onLogin('student')}>Enter as a student <span>→</span></button><button className="landing-secondary" onClick={() => onLogin('teacher')}>Teacher access <span>↗</span></button></div><div className="social-proof"><div className="avatar-stack"><span>AS</span><span>IG</span><span>RM</span><b>+</b></div><p><strong>12k+</strong> students already<br />finding their flow</p></div></div><div className="landing-visual" aria-hidden="true"><div className="visual-glow" /><div className="visual-grid" /><div className="visual-orbit orbit-a" /><div className="visual-orbit orbit-b" /><div className="visual-core"><span>U</span></div><div className="visual-card card-schedule"><small>NEXT UP</small><strong>Design studio</strong><span>11:30 · Studio 2</span></div><div className="visual-card card-stats"><span className="stat-ring">92%</span><small>Showing up<br />looks good on you.</small></div><span className="visual-spark spark-a">✦</span><span className="visual-spark spark-b">✧</span></div></section>
    <section className="landing-marquee"><span>CLASSES</span><i>✦</i><span>COMMUNITY</span><i>✦</i><span>COLLABORATION</span><i>✦</i><span>YOUR FLOW</span><i>✦</i><span>CLASSES</span></section>
    <section className="landing-features" id="features"><div className="feature-heading"><p className="eyebrow">BUILT AROUND YOU</p><h2>Less admin.<br /><em>More main character.</em></h2></div><div className="feature-tabs">{features.map(([icon, title, text], index) => <button className={activeFeature === index ? 'active' : ''} onClick={() => setActiveFeature(index)} key={title}><span>{icon}</span><div><strong>{title}</strong><small>{text}</small></div><b>0{index + 1}</b></button>)}</div></section>
    <footer className="landing-footer"><span>UniVerse © 2026</span><span>Where campus meets convenience.</span><button onClick={() => onLogin('student')}>Get started →</button></footer>
  </main>
}
