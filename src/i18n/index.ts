import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'

import ar from './locales/ar.json'
import en from './locales/en.json'

const defaultLanguage = 'ar'
const supportedLanguages = ['ar', 'en'] as const
const storageKey = 'codecraft-playground:language'

const i18n = createInstance()

function readLanguagePreference() {
  try {
    const saved = window.localStorage.getItem(storageKey)
    return supportedLanguages.find((language) => language === saved) ?? defaultLanguage
  } catch {
    return defaultLanguage
  }
}

i18n.on('languageChanged', (language) => {
  const activeLanguage = i18n.resolvedLanguage ?? language
  document.documentElement.lang = activeLanguage
  document.documentElement.dir = i18n.dir(activeLanguage)

  try {
    window.localStorage.setItem(storageKey, activeLanguage)
  } catch {
    // The active language remains available for this session when storage is blocked.
  }
})

export const i18nReady = i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar }, en: { translation: en } },
  supportedLngs: [...supportedLanguages],
  lng: readLanguagePreference(),
  fallbackLng: defaultLanguage,
  interpolation: { escapeValue: false },
})
