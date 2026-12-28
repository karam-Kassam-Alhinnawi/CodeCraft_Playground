import type {Course} from '../types/learning'
import type {ChallengeProgress} from '../db/database'

export const XP = {
    lesson: 20,
    challenge: 30,
    firstAttempt: 10,
    module: 100,
    course: 300,
} as const 
export type Activity = keyof typeof XP
export const activites = Object.keys(XP) as Activity[]

export function firstTry(progress: ChallengeProgress, first?: ChallengeProgress) {
    if(!progress.completedAt || progress.attempts < 1) return false
    if(progress.firstAttemptPassed !== undefined) return progress.firstAttemptPassed
    if(first?.attempts === 1) return Boolean(first.completedAt) && first.failures === 0
    return progress.failures === 0
}

export function previousCourseCredits(completed: readonly string[]){
    const previous = {
        'ai-foundations': ['what-is-ai', 'how-models-write', 'give-ai-context', 'check-ai-answers', 'build-study-cards'],
        'prompt-engineering': ['define-the-task', 'add-context', 'choose-the-format']
    }
    return Object.entries(previous) 
    .filter(([, ids]) => ids.every(id => completed.includes(id)))
    .map(([id]) => id)
}

type Catalog = readonly Pick<Course, 'id' | 'modules'>[]

export function calculateXP(catalog: Catalog, completed: readonly string[],
   challenges: ReadonlyMap<string, ChallengeProgress>,
   legacyCourseCredits: readonly string[] = [],
) {
    const done = new Set(completed)
    const count = {lesson: 0, challenge: 0, firstAttempt: 0, module: 0, course: 0}
    for (const course of catalog) {
        const credited = legacyCourseCredits.includes(course.id)
        let complete = course.modules.length > 0
        for(const unit of course.modules) {
            const finished = unit.lessons.filter(lesson => done.has(lesson.id)).length 
            count.lesson += finished
            const wasEarned = credited && (unit.id === 'first-steps' || unit.id === 'prompt-basics')
            if(wasEarned || (finished > 0 && finished === unit.lessons.length))
            count.module++
        else complete = false
        }
        if(complete || credited) count.course++

    }
    for(const progress of challenges.values()){
        if(!progress.completedAt || progress.attempts < 1) continue
        count.challenge++
        if(firstTry(progress)) count.firstAttempt++
    }
    const total = activites.reduce((sum, type) => sum + count[type] * XP[type], 0)
    return {total, count}
}

export type Experience = ReturnType<typeof calculateXP>