import {describe, expect, it} from 'vitest'
import type {ChallengeProgress} from '../db/database'
import { calculateXP } from './xp'
import { achievementFacts, evaluateAchievements, streak, studyDay, type Facts } from './achievements'

const none: Facts = {lessons: 0, challenges: 0, modules: 0, prompt: false, workflow: false}

const now = new Date(2026, 11, 27, 15)
const today = studyDay(now)
const earned = (change: Partial<Facts>) => 
evaluateAchievements({...none, ...change}, [], {}, now)
const passed: ChallengeProgress = {
    attempts: 2, failures: 1, bestScorePercent: 100, usedHintIds: [], completedAt: now.toISOString(),
}

describe('Achievement conditions', () => {
    it('unblocks a lesson separately from a full module', () => {
        expect(earned({lessons: 1}).added).toEqual(['first-lesson'])
        expect(earned({lessons: 3, modules: 1}).added).toEqual(['first-lesson', 'first-module'])
    })
    it('requires a passed prompt or workflow challenge for historical credit', () => {
        const attempts = new Map([['prompt-caption', {...passed, completedAt: undefined}], ['tokens-trim', passed]])
        const before = achievementFacts(calculateXP([], [], attempts), attempts)
        expect(earned(before).added).toEqual([])
        attempts.set('prompt-caption', passed)
        attempts.set('agent-email', passed)
        const after = achievementFacts(calculateXP([], [], attempts), attempts)
        expect(earned(after).added).toEqual(['first-prompt', 'first-workflow'])
    })
    it('counts unique successful challenges, not repeated submissions', () => {
        const attempts = new Map<string, ChallengeProgress>()
        for(let i = 0; i < 10; i++) attempts.set(String(i%4), passed)
        const check = () => earned(achievementFacts(calculateXP([],[],attempts), attempts)).added
        expect(check()).toEqual([])
        attempts.set('fifth', passed)
        expect(check()).toEqual(['five-challenges'])
    })
    it('only announces new unlocks and preserves their orignal dates', () => {
        const before = earned({workflow: true})
        const after = evaluateAchievements({...none, workflow: true}, [], before.unlocked, new Date(2027, 0, 1))
        expect(after.added).toEqual([])
        expect(after.unlocked).toEqual(before.unlocked)
    })
})

describe('Local learning days', () => {
    it('uses the calendar across midnight, leap day and year boundaries', () => {
        expect(studyDay(new Date(2027, 0, 1)) - studyDay(new Date(2026, 11, 31, 23, 59))).toBe(1)
        expect(studyDay(new Date(2024, 2, 1)) - studyDay(new Date(2024, 1, 28))).toBe(2)
    })
    it('does not count duplicates or future dates and allows today to remain open', () => {
        expect(streak([5,6,5,6,10], 7)).toEqual({current: 2, best: 2})
        expect(streak([5,6],8)).toEqual({current: 0, best: 2})
        expect(streak([5,6,8], 8)).toEqual({current: 1, best: 2})
    })
    it('requires seven consecutive days and keeps the award after a gap', () => {
        const days = Array.from({length: 7}, (_, i) => today - i)
        expect(evaluateAchievements(none, days.slice(1), {}, now).added).toEqual([])
        const result = evaluateAchievements(none, days, {}, now)
        expect(result.added).toEqual(['seven-day-streak'])
        const later = evaluateAchievements(none, days, result.unlocked, new Date(2027, 0, 2))
        expect(later.current).toBe(0)
        expect(later.unlocked).toEqual(result.unlocked)
        expect(later.added).toEqual([])
    })
})
