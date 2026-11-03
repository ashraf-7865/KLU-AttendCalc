import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// ── THEME TOGGLE ──────────────────────────────────────────────────────────────
// VERSION B (dark): import below is ACTIVE
// VERSION A (light): comment out the line below to restore the original theme
// import './theme-dark.css'  // VERSION B (dark) — disabled; Version A (light) is active
// ─────────────────────────────────────────────────────────────────────────────
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
