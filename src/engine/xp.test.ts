import {describe, expect, it} from 'vitest'
import type { ChallengeProgress } from '@/db/database'
import {calculateXP, firstTry} from './xp'

const lesson = (id: string) => ({id, topic: id})
const catalog = [{id: 'course', modules: [
    {id: 'one', titleKey: 'one', lessons: [lesson('a'), lesson('b')]},
    {id: 'two', titleKey: 'two', lessons: [lesson('c')]}
]}]

const passed: ChallengeProgress = {
    attempts: 1, failures: 0, bestScorePercent: 100, usedHintIds: [],
    completedAt: '2026-12-27T00:00:00.000Z'
}

const failed: ChallengeProgress = {
    ...passed, failures: 1, bestScorePercent: 0, completedAt: undefined
}

const total = (done:string[]) => calculateXP(catalog, done, new Map()).total

describe('CodeCraft XP', () => {
    it('ignores repeated IDs and lessons outside the catalog', () => {
        expect(total(['a', 'a', 'missing'])).toBe(20)
    })
    it('seperates module and course completion and stacks final rewards', () => {
        expect(total(['a', 'b'])).toBe(140)
        expect(total(['a','b','c'])).toBe(560)
    })
    it('only credits passed challenges and a verified first attempt', () => {
        const result = calculateXP(catalog, [], new Map<string, ChallengeProgress>([
            ['first', passed], ['failed', failed],
            ['retry', {...passed, attempts: 2, failures: 1, firstAttemptPassed: false}],
        ]))
        expect(result.total).toBe(70)
        expect(result.count.firstAttempt).toBe(1)
    })
    it('retains the first-attempt bonus after later failures', () => {
        expect(firstTry ({...passed, attempts: 4, failures: 3, firstAttemptPassed: true})).toBe(true)
    })
    it('uses the first row to resolve older mixed results without guessing', () => {
        const mixed = {...passed, attempts: 2, failures: 1}
        expect(firstTry(mixed, passed)).toBe(true)
        expect(firstTry(mixed, failed)).toBe(false)
        expect(firstTry(mixed)).toBe(false)
    })
})