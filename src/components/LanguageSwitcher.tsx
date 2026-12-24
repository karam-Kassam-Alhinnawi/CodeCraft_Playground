import {useTranslation} from 'react-i18next'

import {Button} from './ui'

const languageNames = {ar: 'العربية', en: 'English'}

type LanguageSwitcherProps = {
    className?: string
}

export function LanguageSwitcher({className}: LanguageSwitcherProps){
    const {i18n} = useTranslation()
    const nextLanguage = i18n.resolvedLanguage === 'en' ? 'ar' : 'en'

    return (
        <Button
        className={className}
        onClick={() => void i18n.changeLanguage(nextLanguage)}
        variant="outline"
        lang={nextLanguage}
        dir={nextLanguage === 'ar' ? 'rtl' : 'ltr'}
        >
            {languageNames[nextLanguage]}
        </Button>
    )
}