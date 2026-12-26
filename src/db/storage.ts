import Dexie from 'dexie'
import {courses, lessons, loadLesson, progress} from '../data/catalog'
import {
    db, localUserId as userId, progressSchema, type QuizDraft, 
    type LessonProgress, draftSchema,
    type ChallengeProgress, type Settings,
} from './database'

const prefix = 'codecraft-playground:'

export const challengeKey = (id: string) => 'challenge:' + id

function readCache(key: string) {
   try {return localStorage.getItem(prefix + key)} 
   catch {return null}
} 

function writeCache(key: string, value: string){
    try {
        localStorage.setItem(prefix + key, value)
        return true
    } catch {return false}
}

function cachedJSON(key: string): unknown {
   try {return JSON.parse(readCache(key) ?? 'null')} 
   catch{return null}
}

let settings: Settings = { userId, language: 'ar', theme: 'system'}
let completed: string[] = []

const challenges = new Map<string, ChallengeProgress>()
let available = false
export function databaseAvailable() {return available}
export function getSettings() {return settings}

export function saveSetting<K extends 'language' | 'theme'>(key: K, value: Settings[K]){
    if (settings[key] === value) return
    settings = {...settings, [key]: value}
    writeCache(key, value)
    if(available) {
        void db.settings.update(userId, {[key]: value}).catch(reportFailure)
    }
}

function reportFailure(error: unknown){
    console.warn('CodeCraft could not persist a database change. Using browser cache.', error)
}

export function readCompleted() {
    const cached = cachedJSON('lessons')
    const ids = new Set([...completed, ...(Array.isArray(cached) ? cached : [])])
    return lessons.filter(lesson => ids.has(lesson.id)).map(lesson => lesson.id)
}

async function unlock(achievementId: string, unlockedAt: string){
    if(!await db.achievements.get([userId, achievementId])) {
        await db.achievements.add({userId, achievementId, unlockedAt})
    }
}

async function updateCourses(ids: string[], imported: boolean){
    const now = new Date().toISOString()
    const rows = await db.lessonProgress.where('[userId+status]').equals([userId, 'completed']).toArray()

    const known = new Set(rows.map(row => row.lessonId))

    for (const course of courses) {
    const done = course.lessons.filter(l => known.has(l.id) || ids.includes(l.id))
        if(!done.length) continue
        for(const lesson of done) {
            if (known.has(lesson.id)) continue
            await db.lessonProgress.put({
                ...await db.lessonProgress.get([userId, lesson.id]),
                userId, courseId: course.id, lessonId: lesson.id, status: 'completed',
                ...(imported ? {} : {completedAt: now})
            })
            known.add(lesson.id)
        }

        const total = course.lessons.length
        const previous = await db.courseProgress.get([userId, course.id])
        const completedLessonIds = done.map(l => l.id)

        if(previous?.totalLessons !== total ||
            previous.completedLessonIds.length !== done.length ||
            completedLessonIds.some((id, i) => previous.completedLessonIds[i] !== id)) {
                await db.courseProgress.put({
                    userId, courseId: course.id, completedLessonIds, totalLessons: total,
                    status: done.length === total ? 'completed' : 'in-progress', updatedAt: now,
                })
            }
        await unlock('first-lesson', now)
        if(done.length === total) await unlock('first-course', now)
    }
    return [...known]
}

export function saveCompleted(ids: string[]){
    completed = ids
    writeCache('lessons', JSON.stringify(ids))
    if(!available) return 
    void db.transaction('rw', db.lessonProgress, db.courseProgress, db.achievements, () => updateCourses(ids, false)).catch(reportFailure)
}

export function cachedChallenge(id: string) {
    const parsed = progressSchema.safeParse(cachedJSON(challengeKey(id)))
    const stored = challenges.get(id)
    if(!parsed.success) return stored
    if(!stored || parsed.data.attempts > stored.attempts || 
     (parsed.data.attempts === stored.attempts && parsed.data.usedHintIds.length > stored.usedHintIds.length   
    )) {
        return parsed.data
    }
    return stored
}

export function cacheChallenge(id: string, value: ChallengeProgress) {
    challenges.set(id, value)
    return writeCache(challengeKey(id), JSON.stringify(value))
}

export function latestAttempt(id: string){
    return db.challengeAttempts.where('[userId+challengeId]').equals([userId, id]).last()
}

async function importChallenges() {
    const keys = await db.challengeAttempts.where('[userId+challengeId]').between([userId, Dexie.minKey], [userId, Dexie.maxKey]).uniqueKeys()

    const ids = new Set<string>()
    for(const key of keys) {
      if(Array.isArray(key) && typeof key[1] ===  'string') ids.add(key[1])
    }

    const start = prefix + challengeKey('')

    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i)
            if(key?.startsWith(start) && key.length > start.length) ids.add(key.slice(start.length))
        }
    } catch{}

    for (const id of ids) {
        const current = await latestAttempt(id)
        if(current) challenges.set(id, current.progress)
        const progress = cachedChallenge(id)
      
        if(!progress || progress === current?.progress) continue
        await db.challengeAttempts.put({
            userId, challengeId: id, attemptNumber: progress.attempts, progress, submission: current?.attemptNumber === progress.attempts ? current.submission : undefined,
        })
        challenges.set(id, progress)
    }
}

export async function initializeDatabase() {
    const theme = readCache('theme')
    const language = readCache('language')
    try {
        await db.open()
        await db.transaction('rw', [
            db.userProfile, db.settings, db.courseProgress, db.lessonProgress, db.achievements, db.challengeAttempts,
        ], async () => {
            if(!await db.userProfile.get(userId)) {
                await db.userProfile.add({id: userId, createdAt: new Date().toISOString()})
            }
            const existing = await db.settings.get(userId)
            settings = {
                userId,
                language: language === 'en'
                || language === 'ar' ? language: existing?.language ?? 'ar',
                theme: theme === 'light' || theme === 'dark' ? theme: existing?.theme ?? 'system'
            }
            await db.settings.put(settings)
            completed = await updateCourses(readCompleted(), true)
            const rows = await db.lessonProgress.where('userId').equals(userId).toArray()
            for(const row of rows) {
                if(row.lastVisitedAt) visits.set(row.lessonId, row.lastVisitedAt)
                for (const[id, draft] of Object.entries(row.drafts ?? {})) {
                  const parsed = draftSchema.safeParse(draft)
                  if (parsed.success) drafts.set(id, parsed.data)
                }
            }
        })
        available = true

        if(!readCache('language')) writeCache('language', settings.language)
        if(!readCache('theme') && settings.theme !== 'system') writeCache('theme', settings.theme)
        if(completed.length && !readCache('lessons')) writeCache('lessons', JSON.stringify(completed))
        for (const [id, value] of challenges) {
          if (!readCache(challengeKey(id))) writeCache(challengeKey(id), JSON.stringify(value))
        }
    } catch (error) {
        available = false
        if(language === 'en' || language === 'ar') settings.language = language
        if(theme === 'light' || theme === 'dark') settings.theme = theme
        reportFailure(error)  
    }
}

const drafts = new Map<string, QuizDraft>()
const visits = new Map<string, string>()

export function readDraft(id: string) {
    const local = draftSchema.safeParse(cachedJSON('draft:' + id))
    const stored = drafts.get(id)
    return local.success && (!stored || local.data.savedAt > stored.savedAt) ? local.data : stored
}

function visitTime(lessonId: string) {
    const cached = readCache('visit:' + lessonId)
    const stored = visits.get(lessonId) ?? ""
    return cached && Number.isFinite(Date.parse(cached)) && cached > stored ? cached : stored
}

async function editLesson(lessonId: string, change: (row: LessonProgress) => void) {
    const loaded = loadLesson(lessonId, readCompleted())
    if(!available || !loaded || loaded.locked) return false
    try {
        await db.transaction('rw', db.lessonProgress, async () => {
            const row = await db.lessonProgress.get([userId, lessonId]) ?? {
                userId, lessonId, courseId: loaded.course.id, status: 'in-progress' as const,
            }
            change(row)
            await db.lessonProgress.put(row)
        })
        return true
    } catch (error) {
        reportFailure(error)
        return false
    }
}

export function rememberLesson(id: string) {
    const loaded = loadLesson(id, readCompleted())
    if(!loaded || loaded.current?.id !== id) return
    const now = new Date().toISOString()
    visits.set(id, now)
    writeCache('visit:' + id, now)
    void editLesson(id, row => {row.lastVisitedAt = now})
}

export async function saveDraft(lessonId: string, id: string, draft: QuizDraft) {
    drafts.set(id, draft)
    const cached = writeCache('draft:' + id, JSON.stringify(draft))
    const stored = await editLesson(lessonId, row=>{
        row.drafts = {...row.drafts, [id]: draft}
    })
    return cached || stored
}

export function courseState(course: typeof courses[number], completedIds: string[]) {
    const state = progress(course, completedIds)
    let visited = ""
    let attempts = 0
    for(const lesson of course.lessons) {
       const time = visitTime(lesson.id)
       if(time > visited) visited = time
       for (const challenge of lesson.challenges ?? []) {
        attempts += cachedChallenge(challenge.id)?.attempts ?? 0
       }
    }
    return {course, ...state, attempts, visited, started: Boolean(visited || state.count || attempts)}
}

export function continueLearning(completedIds: string[]){
    const candidates = courses.map(c => courseState(c, completedIds)).filter(state => state.next)
    return candidates.sort((a,b) => 
    b.visited.localeCompare(a.visited) || Number(b.started) - Number(a.started)
    )[0]
}