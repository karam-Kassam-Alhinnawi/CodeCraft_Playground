import type { ChallengeProgress } from "@/db/database";
import type {Experience} from './xp'

export const targets = {
    'first-lesson': 1,
    'first-prompt': 1,
    'five-challenges': 5,
    'first-workflow': 1,
    'first-module': 1,
    'seven-day-streak': 7
} as const 

export type BadgeId = keyof typeof targets
export const badgeIds = Object.keys(targets) as BadgeId[]
export type Unlocks = Partial <Record<BadgeId, string>>

export function validUnlockDate(date?: string): date is string {
    return Boolean(date && Number.isFinite(Date.parse(date)))
}

export function studyDay(date = new Date()) {
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
}

export function streak(days: readonly number[], today = studyDay()) {
    const unique = [...new Set(days)].filter(d => Number.isInteger(d) && d<= today).sort((a,b) => a-b)
    let previous: number | undefined
    let run = 0
    let best = 0
    for (const day of unique){
        run = previous === day - 1 ? run + 1 : 1
        best = Math.max(best, run)
        previous = day
    }
    return {current: previous !== undefined && previous >= today - 1 ? run : 0, best}
}

export function achievementFacts(xp: Experience, challenges: ReadonlyMap<string, ChallengeProgress>) {
    let prompt = false
    let workflow = false
    for (const [id, value] of challenges) {
        if(!value.completedAt || value.attempts < 1) continue
        if(id.startsWith('prompt-')) prompt = true
        if(id.startsWith('agent-')) workflow = true
    }
    return {
        lessons: xp.count.lesson, modules: xp.count.module, challenges: xp.count.challenge, prompt, workflow
    }
}

export type Facts = ReturnType<typeof achievementFacts>

export function evaluateAchievements(facts: Facts, days: readonly number[], earned: Unlocks,
    now = new Date()
) {
    const today = studyDay(now)
    const {current, best} = streak(days, today)
    const values = {
        'first-lesson': facts.lessons,
        'first-prompt': Number(facts.prompt),
        'five-challenges': facts.challenges,
        'first-workflow': Number(facts.workflow),
        'first-module': facts.modules,
        'seven-day-streak': best,
    }

    const unlocked = {...earned}
    const added: BadgeId[] = []
    for(const id of badgeIds) {
        if(!unlocked[id] && values[id] >= targets[id]) 
        {
            unlocked[id] = now.toISOString()
            added.push(id)
        }
    }
    return {unlocked, added, current, days, best, today, activeToday: days.includes(today), values}
}