import {useOutletContext} from 'react-router-dom'
import {useTranslation} from 'react-i18next'
import type {Track} from '../data/catalog'
import {useLayoutEffect, useState} from 'react'
import {lessons, loadLesson, type LessonId} from '../data/catalog'

function readPreference(key: string) {
    try{
        return localStorage.getItem('codecraft-playground:' + key)
    } catch {
        return null
    }
}

function savePreference(key: string, value: string){
    try{
        localStorage.setItem('codecraft-playground:' + key, value)
    } catch {
        // It will keep using the currnt React state when there's no storage available
    }
}

export function useTheme() {
    const [theme, setTheme] = useState(() => {
        const saved = readPreference('theme')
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
        savePreference('theme', next)
    }

    return {theme, toggleTheme}
}

function readProgress(): LessonId[] {
    try {
        const saved: unknown = JSON.parse(readPreference('lessons') ?? '[]')
        if(Array.isArray(saved)) {
            return lessons.filter((lesson) => saved.includes(lesson.id)).map((lesson) => lesson.id)
        }
    } catch {

    }
    return []
}

export function useProgress() {
    const [completed, setCompleted] = useState(readProgress)

    useLayoutEffect(() => {
        function refresh(event: StorageEvent) {
            if(event.key === 'codecraft-playground:lessons' || event.key === null) setCompleted(readProgress())
        }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
    }, [])

    function completeLesson(id: LessonId) {
        const known = [...new Set([...completed, ...readProgress()])]
        const loaded = loadLesson(id, known)
        if(!loaded || loaded.locked || known.includes(id)) return 
        const next = [...known, id]
        setCompleted(next)
        savePreference('lessons', JSON.stringify(next))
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
        title: t(course.titleKey as 'road.title' | 'course.title'),
        intro: t(course.introKey as 'road.intro' | 'course.intro')
    })
}

