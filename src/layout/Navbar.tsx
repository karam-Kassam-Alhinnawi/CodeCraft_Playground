import {Globe2, Moon, PanelLeft, Sun} from 'lucide-react'
import {useTranslation} from 'react-i18next'
import {useLocation } from 'react-router-dom'
import {LanguageSwitcher} from '../components/LanguageSwitcher'
import {Button} from '../components/ui'
import {Brand} from './Navigation.tsx'
import {sectionFor} from './navigation.ts'
import type {useTheme} from './preferences'
import { XPBadge } from '@/components/Experience.tsx'

type NavbarProps = ReturnType<typeof useTheme> & {
    collapsed: boolean
    onToggle: () => void
}

export function Navbar({collapsed, onToggle, theme, toggleTheme}: NavbarProps){
    const {t} = useTranslation()
    const section = sectionFor(useLocation().pathname)
    const themeLabel = theme === 'dark' ? t('shell.lightSwitch') : t('shell.darkSwitch')
    const ThemeIcon = theme === 'dark' ? Sun : Moon

    return (
        <header className="navbar">
            <div className="navbar-section">
                <Button 
                className="icon-button"
                variant="ghost"
                onClick={onToggle}
                aria-expanded={!collapsed}
                aria-controls="sidebar"
                aria-label={collapsed ? t('shell.expand') : t('shell.collapse')}
                >
                    <PanelLeft className="directional" aria-hidden="true"/>

                </Button>
                <span>{section ? t(`nav.${section}`):'CodeCraft Playground'}</span>

            </div>
            <Brand/>
            <div className="navbar-tools">
                <XPBadge/>
                <div className="language-control">
                   <Globe2 size={18} aria-hidden="true"/>
                   <LanguageSwitcher className="language-button"/>    
                 </div>         

                 <Button
                 className="icon-button"
                 onClick={toggleTheme}
                 variant="ghost"
                 title={themeLabel}
                 aria-label={themeLabel}
                    >
                        <ThemeIcon aria-hidden="true"/>
                    </Button>
               </div>
        </header>
    )
}
