import { StrictMode } from 'react'
import { i18nReady } from './i18n'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/alexandria'
import '@fontsource-variable/manrope'
import '@fontsource-variable/plus-jakarta-sans'

import { App } from './App'
import './index.css'

void i18nReady.then(() => {
  createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
})
