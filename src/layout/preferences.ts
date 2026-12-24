import {useLayoutEffect, useState} from 'react'
import {lessons, type LessonId} from '../data/catalog'

function readPreference(key: string){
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
        // the current react state will be used when there is no available storage
    }
}

export function useTheme() {
    const[theme, setTheme] = useState(() => {
        const saved = readPreference('theme')
        if(saved==='dark' || saved === 'light') return saved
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
    try{
        const saved: unknown = JSON.parse(readPreference('lessons') ?? '[]')
        if(Array.isArray(saved)){
            return lessons.filter((lesson) => saved.includes(lesson.id)).map((lesson) => lesson.id) 
        }
    } catch {
        //
    }
    return []
}

export function useProgress(){
    const [completed, setCompleted] = useState(readProgress)

    useLayoutEffect(() => {
        function refresh(event: StorageEvent){
            if(event.key === 'codecraft-playground:lessons' || event.key===null)
                setCompleted(readProgress())
        }
        window.addEventListener('storage', refresh)
        return () => window.removeEventListener('storage', refresh)
    })

    function completeLesson(id: LessonId) {
        const known = [...new Set([...completed, ...readProgress()])]
        const loaded = loadLesson(id, known)
        if(!loaded || loadeed.locked || known.includes(id)) return
        const next = [...known, id]
        setCompleted(next)
        savePreference('lessons', JSON.stringify(next))
    }
    return {completed, completeLesson}
}

