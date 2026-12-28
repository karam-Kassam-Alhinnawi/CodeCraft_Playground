import Dexie from 'dexie'
import {activites, calculateXP, firstTry, previousCourseCredits, type Experience} from '../engine/xp'
import {courses, lessons, loadLesson, progress} from '../data/catalog'
import {
    db, localUserId as userId, progressSchema, draftSchema, type ChallengeProgress, type LessonProgress, type QuizDraft, type Settings,} from './database'
import { achievementFacts } from '@/engine/achievements'
import {recordStudy, restoreAchievements, syncAchievements} from './achievementStore'

const prefix = 'codecraft-playground:'
export const challengeKey = (id: string) => 'challenge:' + id
function readCache(key: string){
    try{
        return localStorage.getItem(prefix + key)
    } catch {return null}
}

function writeCache(key: string, value: string){
    try{
        localStorage.setItem(prefix + key, value)
        return true
    } catch {return false}
}

function cachedJSON(key: string): unknown {
    try {return JSON.parse(readCache(key) ?? 'null')} catch {return null}
}

let settings: Settings = {userId, language: 'ar', theme: 'system'}
let completed: string[] = []
const challenges = new Map<string, ChallengeProgress>()
let available = false
let legacyCredits: string[] = []

function importedCredits(ids: string[]){
    const cached = cachedJSON('legacyCourseCredits')
    const earned = previousCourseCredits(ids)
    return Array.isArray(cached) ? earned.filter(id => cached.includes(id)) : earned
}

export function databaseAvailable() {return available}
export function getSettings() {return settings}

export function saveSetting<K extends 'language' | 'theme'>(key: K, value: Settings[K]){
    if(settings[key] === value) return
    settings = {...settings, [key]: value}
    writeCache(key, value)

    if(available){
        void db.settings.update(userId, {[key]: value}).catch(reportFailure)
    }
}

function reportFailure(error: unknown) {
    console.warn('CodeCraft could not presist a database change. Using browser cache', error)
}

export function readCompleted() {
    const cached = cachedJSON('lessons')
    const ids = new Set([...completed, ...(Array.isArray(cached) ? cached: [])])
    return lessons.filter(lesson => ids.has(lesson.id)).map(lesson => lesson.id)
}

async function unlock(achievementId: string, unlockedAt: string) {
    if(!await db.achievements.get([userId, achievementId])) {
        await db.achievements.add({userId, achievementId, unlockedAt})
    }
}

async function updateCourses(ids: string[], imported: boolean) {
    const now = new Date().toISOString()
    const rows = await db.lessonProgress.where('[userId+status]').equals([userId, 'completed']).toArray()
    const known = new Set(rows.map(row => row.lessonId))
    for (const course of courses) {
        const done = course.lessons.filter(l => known.has(l.id) || ids.includes(l.id))
        if(!done.length) continue
        for(const lesson of done) {
            if(known.has(lesson.id)) continue
            await db.lessonProgress.put({
                ...await db.lessonProgress.get([userId, lesson.id]), userId, courseId: course.id, lessonId: lesson.id, status: 'completed',
                ...(imported ? {} : {completedAt: now}),
            })
            known.add(lesson.id)
        }
        const total = course.lessons.length
        const previous = await db.courseProgress.get([userId,course.id])
        const completedLessonIds = done.map(l => l.id)
        if(previous?.totalLessons !== total || previous.completedLessonIds.length !== done.length || completedLessonIds.some((id, i) => previous.completedLessonIds[i] !== id)) {
            await db.courseProgress.put({
                userId, courseId: course.id, completedLessonIds, totalLessons: total,
                status: done.length === total ? 'completed' : 'in-progress', updatedAt: now,
            })
        }
        if(done.length === total) await unlock('first-course', now)
    }
return [...known]
}

export function saveCompleted(ids: string[]){
    const added = ids.some(id => !completed.includes(id) && lessons.some(lesson => lesson.id === id))
    completed = ids 
    writeCache('lessons', JSON.stringify(ids))
    refreshXP(true)
    if(added) recordStudy(achievementFacts(xp, challenges))
    if(!available) return 
    void db.transaction('rw', db.lessonProgress, db.courseProgress, db.achievements, () => updateCourses(ids, false)).catch(reportFailure)
}

export function cachedChallenge(id: string){
    const parsed = progressSchema.safeParse(cachedJSON(challengeKey(id)))
    const stored = challenges.get(id)
    if(!parsed.success) return stored
    if(!stored || parsed.data.attempts > stored.attempts || (parsed.data.attempts === stored.attempts && parsed.data.usedHintIds.length > stored.usedHintIds.length)) {
        return parsed.data
    }
    return stored
}

export function cacheChallenge(id: string, value: ChallengeProgress, submitted: boolean) {
    challenges.set(id, value)
    const cached = writeCache(challengeKey(id), JSON.stringify(value))
    refreshXP(true)
    if (submitted) recordStudy(achievementFacts(xp, challenges))
    return cached
}

export function latestAttempt(id: string){
    return db.challengeAttempts.where('[userId+challengeId]').equals([userId, id]).last()
}

function addCachedIds(ids: Set<string>){
    const start = prefix + challengeKey('')
    try {
        for(let i = 0; i < localStorage.length; i++){
            const key = localStorage.key(i)
            if(key?.startsWith(start) && key.length > start.length)
            ids.add(key.slice(start.length))
        }
    } catch {}
}

async function importChallenges() {
    const keys = await db.challengeAttempts.where('[userId+challengeId]')
    .between([userId, Dexie.minKey], [userId, Dexie.maxKey]).uniqueKeys()
    const ids = new Set<string>()
    for(const key of keys) {
        if(Array.isArray(key) && typeof key[1] === 'string')
            ids.add(key[1])
    }

    addCachedIds(ids)
    for (const id of ids) {
        const current = await latestAttempt(id)
        if(current) challenges.set(id, current.progress)
        let progress = cachedChallenge(id)
        if(!progress) continue
        if(progress.completedAt && progress.firstAttemptPassed === undefined) {
            const first = await db.challengeAttempts.get([userId, id, 1])
            progress = {...progress, firstAttemptPassed: firstTry(progress, first?.progress)}
        }
        if(progress === current?.progress) continue 

        await db.challengeAttempts.put({
            userId, challengeId: id, attemptNumber: progress.attempts, progress,
            submission: current?.attemptNumber === progress.attempts? current.submission : undefined,
        })
        challenges.set(id, progress)
    }
}

export async function initializeDatabase() {
    const theme = readCache('theme')
    const language = readCache('language')

    try{
        await db.open()
        await db.transaction('rw', [
            db.userProfile, db.settings, db.courseProgress, db.lessonProgress, 
            db.achievements, db.challengeAttempts,
        ], async () => {
            const profile = await db.userProfile.get(userId)
            if(!profile) {
                await db.userProfile.add({id: userId, createdAt: new Date().toISOString()})
            }
            const existing = await db.settings.get(userId)
            settings = {
                userId, 
                language: language === 'en' || language === 'ar' ? language : existing?.language ?? 'ar',
                theme: theme === 'light' || theme === 'dark' ? theme : existing?.theme ?? 'system',
            }
            await db.settings.put(settings)
            completed = await updateCourses(readCompleted(), true)
            legacyCredits = profile?.legacyCourseCredits ?? importedCredits(completed)
            if(!profile?.legacyCourseCredits){
                await db.userProfile.update(userId, {legacyCourseCredits: legacyCredits})
            }
            const rows = await db.lessonProgress.where('userId').equals(userId).toArray()
            for(const row of rows) {
                const owner = courses.find(c => c.lessons.some(l => l.id === row.lessonId))
                if(owner && owner.id !== row.courseId) {
                    await db.lessonProgress.update([userId, row.lessonId], {courseId: owner.id})
                }
                if(row.lastVisitedAt) visits.set(row.lessonId, row.lastVisitedAt)
                for(const [id, draft] of Object.entries(row.drafts ?? {})) {
                   const parsed = draftSchema.safeParse(draft)
                   if (parsed.success) drafts.set(id, parsed.data)
                }
            }
            await importChallenges()
        })
        available = true 
        if(!readCache('language')) writeCache('language', settings.language)
        if(!readCache('theme') && settings.theme !== 'system')
            writeCache('theme', settings.theme)
        if(completed.length && !readCache('lessons'))
        writeCache('lessons', JSON.stringify(completed))

        for (const [id, value] of challenges) {
            const key = challengeKey(id)
            const cache = progressSchema.safeParse(cachedJSON(key))
            if(!cache.success || cache.data.attempts <value.attempts
                 || (cache.data.attempts === value.attempts && cache.data.firstAttemptPassed === undefined && value.firstAttemptPassed !== undefined && cache.data.usedHintIds.length <= value.usedHintIds.length)){
                writeCache(key, JSON.stringify(value))
            }
        }

    } catch (error) {
        available = false
        legacyCredits = importedCredits(readCompleted())
        if(language === 'en' || language === 'ar') settings.language = language
        if(theme === 'light' || theme === 'dark') settings.theme = theme 
        reportFailure(error)
        const ids = new Set<string>()
        addCachedIds(ids)
        for (const id of ids) {
            const value = cachedChallenge(id)
            if(value) challenges.set(id, value)
        }
    }
    writeCache('legacyCourseCredits', JSON.stringify(legacyCredits))
    refreshXP(false)
    const dates = [...challenges.values()].flatMap(value => value.completedAt ? [value.completedAt] : [])
    await restoreAchievements(achievementFacts(xp, challenges), available, dates)
}

const drafts = new Map<string, QuizDraft>()
const visits = new Map<string, string>()

export function readDraft(id: string) {
    const local = draftSchema.safeParse(cachedJSON('draft:' + id))
    const stored = drafts.get(id)
    return local.success && (!stored || local.data.savedAt> stored.savedAt) ? local.data : stored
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
    const stored = await editLesson(lessonId, row => {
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
        for(const challenge of lesson.challenges ?? []){
            attempts += cachedChallenge(challenge.id)?.attempts ?? 0
        }
    }
    return {course, ...state, attempts, visited, started: Boolean(visited || state.count || attempts)}
}

export function continueLearning(completedIds: string[]) {
    const candidates = courses.map(c => courseState(c, completedIds)).filter(state => state.next)
    return candidates.sort((a,b) => 
     b.visited.localeCompare(a.visited) || Number(b.started) - Number(a.started)
    )[0]
}

let xp = calculateXP(courses, [], new Map())
const listeners = new Set<() => void>()
const awards = new Set<(before: Experience, after: Experience) => void>()

export function readXP() {return xp}

function refreshXP(notify: boolean) {
    const next = calculateXP(courses, readCompleted(), challenges, legacyCredits)
    const before = xp
    if(activites.every(type => before.count[type] === next.count[type])) return

    xp = next
    listeners.forEach(listener => listener())
    if(notify && next.total > before.total) awards.forEach(listener => listener(before, next))
}

function onStorage(event: StorageEvent) {
    const start = prefix + challengeKey('')
    if(event.key?.startsWith(start)){
        const id = event.key.slice(start.length)
        const value = cachedChallenge(id)
    if(value) challenges.set(id, value)

    } else if(event.key !== null && event.key !== prefix + 'lessons')
        return 
        refreshXP(false)
        syncAchievements(achievementFacts(xp, challenges))
}

export function subscribeXP(listener: () => void) {
    if(!listeners.size) window.addEventListener('storage', onStorage)
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
        if(!listeners.size) window.removeEventListener('storage', onStorage)
    }
}

export function onAward(listener: (before: Experience, after: Experience) => void) {
    awards.add(listener)
    return () => {awards.delete(listener)}
}

