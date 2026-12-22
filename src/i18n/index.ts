import {createInstance} from 'i18next'
import {initReactI18next} from 'react-i18next'

import ar from './locales/ar.json'
import en from './locales/en.json'

const defaultLanguage = "en";
const supportedLanguages = ['en', 'ar'] as const
const storageKey = 'codecraft-playground:langauge'

const i18n = createInstance();

function readLangaugePreference(){
    try{
        const saved = window.localStorage.getItem(storageKey);
        return supportedLanguages.find((language) => language === saved) ?? defaultLanguage;
    } catch {
        return defaultLanguage
    }
}

i18n.on('languageChanged', (language) => {
    const activeLanguage = i18n.resolvedLanguage ?? language;
    document.documentElement.lang = activeLanguage;
    document.documentElement.dir = i18n.dir(activeLanguage);
    // document.title = i18n.t('pageTitle') I think there's an error with an infinite for loop here!!

    try{
        window.localStorage.setItem(storageKey, activeLanguage)
    } catch{
        // The active lang will remain avaliable for this session when storage is blocked
    }
})

export const i18nReady = i18n.use(initReactI18next).init({
    resources: {ar: {translation: ar}, en:{translation: en}},
    supportedLngs: [...supportedLanguages],
    lng: readLangaugePreference(),
    fallbackLng: defaultLanguage,
    interpolation: {escapeValue: false},

})