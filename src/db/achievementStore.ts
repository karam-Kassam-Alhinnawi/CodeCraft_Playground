import {z} from 'zod'
import {db, localUserId as userId} from './database'
import {badgeIds, evaluateAchievements, studyDay, type BadgeId, type Facts, type Unlocks} from '../engine/achievements'

const key = 'codecraft-playground:achievements'
const schema = z.object({
    days: z.array(z.number().int()),
    unlocked: z.record(z.string(), z.iso.datetime()),
})
type History = {days: number[]; unlocked: Unlocks}
const empty = (): History => ({days: [], unlocked: {}})
let history = empty()
let facts: Facts = {lessons: 0, challenges: 0, modules: 0, prompt: false, workflow: false}
let state = evaluateAchievements(facts, [], {})
let connected = false
const listeners = new Set<() => void>()
const notices = new Set<(ids: BadgeId[]) => void>()

function cached(): History {
    try {
        const parsed = schema.safeParse(JSON.parse(localStorage.getItem(key) ?? 'null'))
        if(parsed.success) return parsed.data
    } catch {}
    return empty()
}

function merge(a: History, b: History): History {
    const unlocked: Unlocks = {}
    for(const id of badgeIds) {
        const x = a.unlocked[id], y = b.unlocked[id]
        const date = x && y ? (x < y ? x : y) : x ?? y
        if(date) unlocked[id] = date
    }
    return {days: [...new Set([...a.days, ...b.days])].sort((x, y) => x-y), unlocked}
}

function cache() {
    try {localStorage.setItem(key, JSON.stringify(history))}
    catch {}
}

function publish(next: History, notify: boolean) {
    state = evaluateAchievements(facts, next.days, next.unlocked)
    history = {days: next.days, unlocked: state.unlocked}
    listeners.forEach(listener => listener())
    if(notify && state.added.length) notices.forEach(listener => listener(state.added))
}

async function persist(snapshot: History){
    if(!connected) return
    try {
        const saved = await db.transaction('rw', db.userProfile, db.achievements, async () => {
            const profile = await db.userProfile.get(userId)
            const rows = await db.achievements.where('userId').equals(userId).toArray()
            const stored: Unlocks = Object.fromEntries(rows.map(row => [row.achievementId, row.unlockedAt]))
            const combined = merge(snapshot, {days: profile?.studyDays ?? [], unlocked: stored})
            const {unlocked} = evaluateAchievements(facts, combined.days, combined.unlocked)
            if(!profile?.studyDays || profile.studyDays.length !== combined.days.length) {
                await db.userProfile.update(userId, {studyDays: combined.days})
            }
            for(const id of badgeIds) {
                const unlockedAt = unlocked[id]
                if(unlockedAt && !stored[id]) await db.achievements.add({userId, achievementId: id, unlockedAt})
            }
        return {days: combined.days, unlocked}
        })
        const merged = merge(history, saved)
        if(JSON.stringify(merged) !== JSON.stringify(history)) {
            publish(merged, false)
            cache()
        }
    } catch (error) {
        console.warn('CodeCraft could not store achievements in IndexedDB', error)
    }
}

export async function restoreAchievements(initial: Facts, available: boolean, knownDates: string[]) {
    facts = initial 
    connected = available
    let restored = cached()
    const dates = new Set(restored.days)
    function include(iso?:string){
        if(!iso) return
        const day = studyDay(new Date(iso))
        if(Number.isFinite(day)) dates.add(day)
    }
    
    if(connected) {
        try {
            const profile = await db.userProfile.get(userId)
            const rows = await db.achievements.where('userId').equals(userId).toArray()
            restored = merge(restored, {
                days: profile?.studyDays ?? [],
                unlocked: Object.fromEntries(rows.map(row => [row.achievementId, row.unlockedAt])),
            })
            if(!profile?.studyDays) {
                knownDates.forEach(include)
                await db.lessonProgress.where('userId').equals(userId).each(row => include(row.completedAt))
                await db.challengeAttempts.where('userId').equals(userId).each(row => include(row.submission?.submittedAt))
            }
        } catch (error) {console.warn('CodeCraft could not read achievement history', error)}
    } else if(!dates.size) {
        knownDates.forEach(include)
    }
    publish(merge(restored, {days: [...dates], unlocked: {}}), false)
    cache()
    await persist(history)
}

export function syncAchievements(nextFacts: Facts) {
    facts = nextFacts
    publish(merge(history, cached()), false)
}

export function recordStudy(nextFacts: Facts) {
    facts = nextFacts
    const next = merge(history, cached())
    const today = studyDay()
    if(!next.days.includes(today)) next.days.push(today)
    publish(next, true)
    cache()
    void persist(history)
}

export function recordWorkflow() {
    recordStudy({...facts, workflow: true})
}

export function readAchievements() {return state}

export function subscribeAchievements(listener:() => void) {
    listeners.add(listener)
    function refresh() {publish(merge(history, cached()), false)}
    let timer: number
    function schedule() {
        window.clearTimeout(timer)
        const now = new Date()
        if(studyDay(now) !== state.today) refresh()
        const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
        timer = window.setTimeout(schedule, midnight.getTime() - now.getTime() + 100)

    }
    schedule()
    window.addEventListener('focus', schedule)
    return () => {
        listeners.delete(listener)
        window.clearTimeout(timer)
        window.removeEventListener('focus', schedule)
    }
}

export function onUnlock(listener: (ids: BadgeId[]) => void) {
    notices.add(listener)
    function changed(event: StorageEvent) {
        if(event.key === key) publish(merge(history, cached()), false)
    }
    window.addEventListener('storage', changed)
    return () => {
        notices.delete(listener)
        window.removeEventListener('storage', changed)
    }
}