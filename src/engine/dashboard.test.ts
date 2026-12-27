import {describe, it, expect} from 'vitest'
import {levelProgress, recentBadges, studyWeek} from './dashboard'
import {studyDay} from './achievements'

describe('Dashboard summaries', () => {
    it('starts at level one and carries only the XP above each threshold', () => {
        expect(levelProgress(0)).toEqual({level: 1, earned: 0, remaining: 250})
        expect(levelProgress(249).remaining).toBe(1)
        expect(levelProgress(250)).toEqual({level: 2, earned: 0, remaining: 250})
        expect(levelProgress(810)).toEqual({level: 4, earned: 60, remaining: 190})
    })

    it('shows seven local dates ending today across New Year', () => {
        const today = studyDay(new Date(2027, 0, 2, 0, 1))
        const week = studyWeek(today, [today - 7, today - 6, today, today, today + 1])
        expect(week.map(day => day.date.getUTCDate())).toEqual([27, 28, 29, 30, 31, 1, 2])
        expect(week.filter(day => day.active).map(day => day.day)).toEqual([today - 6, today])
        expect(studyWeek(today, []).some(day => day.active)).toBe(false)
    })

    it('orders only unlocked badges by time and limits the dashboard to three', () => {
        expect(recentBadges({})).toEqual([])
        expect(recentBadges({
            'first-lesson': '2026-01-05T05:10:00Z', 'first-module': '2026-01-07T05:10:00Z',
            'first-prompt': '2026-01-04T05:10:00x', 'first-workflow': '2026-01-07T05:15:00Z',
        }).map(entry => entry.id)).toEqual(['first-workflow', 'first-module', 'first-lesson'])
    })
})