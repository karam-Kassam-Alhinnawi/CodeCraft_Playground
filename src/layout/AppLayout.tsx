import {useLayoutEffect, useRef, useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Outlet, useLocation, useOutletContext} from 'react-router-dom'
import {Navbar} from './Navbar'
import {MobileNavigation, Sidebar} from './Navigation.tsx'
import {useProgress, useTheme} from './preferences'

type AppContext = ReturnType<typeof useTheme> &
ReturnType<typeof useProgress>

export function usePlayground(){
    return useOutletContext<AppContext>()
}

export function AppLayout(){
    const {pathname} = useLocation()
    const {t} = useTranslation()
    const main = useRef<HTMLElement>(null)
    const [collapsed, setCollapsed] = useState(false)
    const appearance = useTheme()
    const progress = useProgress()

    useLayoutEffect(() => {
        const title = main.current?.querySelector('h1')?.textContent
        document.title = title ? title + ' | CodeCraft Playground' : 'CodeCraft Playground'
    }, [pathname, t])

    useLayoutEffect(() => {
        window.scrollTo(0,0)
        main.current?.focus({preventScroll: true})
    }, [pathname])

    return (
        <div className="app-shell" data-collapsed={collapsed}>
            <a className="skip-link" href="#content">{t('shell.skip')}</a>
            <Sidebar count={progress.completed.length}/>
            <div className="app-body">
                <Navbar {...appearance} collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)}/>
                <main ref={main} id="content" className="app-content" tabIndex={-1}>
                    <Outlet context={{...appearance, ...progress}} />
                </main>
            </div>
            <MobileNavigation/>
        </div>
    )
}

