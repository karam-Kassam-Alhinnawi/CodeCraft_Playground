import {useOutletContext} from 'react-router-dom'
import {useTranslation} from 'react-i18next'
import {useLayoutEffect, useState} from 'react'
import {loadLesson, type LessonId, type Track} from '../data/catalog'
import {getSettings, readCompleted, saveCompleted, saveSetting} from '../db/storage'

export function useTheme() {
    const [theme, setTheme] = useState(() => {
        const saved = getSettings().theme 
        if(saved === 'dark' || saved === 'light') return saved
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    })

    useLayoutEffect(() => {
        document.documentElement.dataset.theme = theme
        const color = getComputedStyle(document.documentElement).getPropertyValue('--color-background')
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color.trim())
    }, [theme])

    function toggleTheme() {
        const next = theme === 'light' ? 'dark' : 'light'
        setTheme(next)
        saveSetting('theme', next)
    }

    return {theme, toggleTheme}
}

export function useProgress() {
    const [completed, setCompleted] = useState(readCompleted)

    useLayoutEffect(() => {
        function refresh(event: StorageEvent) {
            if(event.key === 'codecraft-playground:lessons' || event.key === null) setCompleted(readCompleted())
        }
        window.addEventListener('storage', refresh)
        return () => window.removeEventListener('storage', refresh)
    }, [])

    function completeLesson(id: LessonId) {
        const known = [...new Set([...completed, ...readCompleted()])]
        const loaded = loadLesson(id, known)
        if(!loaded || loaded.locked || known.includes(id)) return
        const next = [...known, id]
        setCompleted(next)
        saveCompleted(next)
    }

    return {completed, completeLesson}
}

type AppContext = ReturnType<typeof useTheme> & ReturnType<typeof useProgress>

export function usePlayground() {
    return useOutletContext<AppContext>()
}

export function useCourseCopy() {
    const {t} = useTranslation()
    return (course: Track) => ({
        title: t(course.titleKey as 'road.title' | 'course.title' | 'pathway.context' | 'pathway.agents'),
        intro: t(course.introKey as 'road.intro' | 'course.intro' | 'pathway.contextIntro' | 'pathway.agentsIntro')
    })
}