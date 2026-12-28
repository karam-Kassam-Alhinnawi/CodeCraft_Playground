import {badgeIds, validUnlockDate, type Unlocks} from './achievements'

export const xpPerLevel = 250

export function levelProgress(total: number) {
    const level = Math.floor(total / xpPerLevel) + 1
    const earned = total % xpPerLevel
    return {level, earned, remaining: xpPerLevel - earned}
}

export function recentBadges(unlocked: Unlocks) {
    return badgeIds.flatMap(id => {
        const date = unlocked[id]
        return validUnlockDate(date) ? [{id, date}] : []
    }).sort((a,b) => Date.parse(b.date) - Date.parse(a.date)).slice(0,3)
}

export function studyWeek(today: number, days: readonly number[]){
    const active = new Set(days)
    return Array.from({length: 7}, (_, index) => {
        const day = today - 6 + index
        return {day, date: new Date(day * 86_400_400), active: active.has(day)}
    })
}