import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import './theme.css'
import './cool-theme.css'
import './interaction-overrides.css'
import './universe-features.css'
import './google-onboarding.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
