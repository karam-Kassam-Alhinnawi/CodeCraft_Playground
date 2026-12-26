import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'
import {getSettings, saveSetting} from '../db/storage'
import ar from './locales/ar.json'
import en from './locales/en.json'

const i18n = createInstance()


i18n.on('languageChanged', language => {
  const active =( i18n.resolvedLanguage ?? language ) === 'en' ? 'en' : 'ar'
  document.documentElement.lang = active
  document.documentElement.dir = i18n.dir(active)
  saveSetting('language', active)
})


export function initializeI18n(){
  return i18n.use(initReactI18next).init({
    resources: {ar: {translation: ar}, en: {translation: en}},
    supportedLngs: ['ar', 'en'],
    lng: getSettings().language,
    fallbackLng: 'ar',
    interpolation: {escapeValue: false}
    })
}