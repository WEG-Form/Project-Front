import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/inter'
import { App } from './app/App'
import { PreferencesProvider } from './app/PreferencesProvider'
import './styles/globals.css'
import './styles/controls.css'
import './styles/workspace.css'

const root = document.getElementById('root')
if (!root) throw new Error('FORM root element is missing')

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <PreferencesProvider>
        <App />
      </PreferencesProvider>
    </BrowserRouter>
  </StrictMode>,
)
