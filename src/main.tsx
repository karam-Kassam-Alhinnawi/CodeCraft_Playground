import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/alexandria'
import '@fontsource-variable/manrope'
import '@fontsource-variable/plus-jakarta-sans'
import { initializeDatabase } from './db/storage'
import { initializeI18n } from './i18n'

import { App } from './App'
import './index.css'

async function start() {
  await initializeDatabase()
  await initializeI18n()
  
  createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
}

void start()