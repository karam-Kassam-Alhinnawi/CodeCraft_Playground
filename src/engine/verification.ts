import {db, localUserId as userId, progressSchema, type ChallengeProgress as Progress, type SavedAnswer} from '../db/database'
import {cachedChallenge, cacheChallenge, challengeKey, databaseAvailable, latestAttempt} from '../db/storage'
import type {Question, TextField} from '../types/learning'
import { firstTry } from './xp'

type Response = Question['response']

export function normalize(value: string) {
    return value.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu, ' ')
    .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
    .replace(/(?:\u0640|[\u064b-\u065f])/g, '')
}

export function matches(field: TextField, value: string) {
    return field.accepted.some(answer => normalize(answer) === normalize(value))
}

export function initial(response: Response) {
    if(response.kind === 'ordering') return response.items.map(item => item.id)
    if(response.kind === 'structured-text') return response.fields.map(() => "")
    return [] as string[]
}

export function grade(response: Response, values: readonly string[]){
    switch(response.kind) {
        case 'single-choice':
            return values.length === 1 && values[0] === response.correctAnswerId
        case 'multiple-choice':
            return values.length === response.correctAnswerIds.length && response.correctAnswerIds.every(id => values.includes(id))
        case 'ordering':
            return values.length === response.correctOrder.length && response.correctOrder.every((id, i) => values[i] === id)
        case 'structured-text':
            return values.length === response.fields.length && 
            response.fields.every((field, i) => matches(field, values[i]))
        case 'free-text':
            return false
    }
}

const temporary = new Set<string>()

export function readProgress(id: string): Progress & {temporary: boolean} {
    const value = cachedChallenge(id) ?? {attempts: 0, failures: 0, bestScorePercent: 0, usedHintIds: []}
    return {...value, temporary: temporary.has(id)}
}

async function update(
    id: string, 
    apply: (progress: Progress) => Progress,
    submission?: {score: number, threshold: number; answers?: SavedAnswer[]},
) {
    async function commit(){
        let previous: Progress = readProgress(id)
        let durable = false
        if(databaseAvailable()){
            try{
                const next = await db.transaction('rw', db.challengeAttempts, async () => {
                    const last = await latestAttempt(id)
                    if(last && last.attemptNumber >= previous.attempts) {
                        previous = {
                            ...last.progress,
                            usedHintIds: [...new Set([...last.progress.usedHintIds, ...previous.usedHintIds])],
                        }
                    }
                    const progress = progressSchema.parse(apply(previous))
                    await db.challengeAttempts.put({
                        userId, challengeId: id, attemptNumber: progress.attempts, progress, submission: submission 
                        ? {...submission, submittedAt: new Date().toISOString()}
                        : last?.attemptNumber === progress.attempts ? last.submission : undefined,
                    })
                    return progress
                })
                durable = true
                return finish(next)
            } catch (error) {
                console.warn('CodeCraft could not store this attempt in IndexedDB.', error)
            }
        }
        return finish(progressSchema.parse(apply(previous)))

        function finish(next: Progress) {
            if(cacheChallenge(id, next, Boolean(submission)) || durable) temporary.delete(id)
            else temporary.add(id)
            
            return {
                progress: {...next, temporary: temporary.has(id)},
                firstPass: !previous.completedAt && Boolean(next.completedAt)
            }
        }
    }

    if(typeof navigator !== 'undefined' && navigator.locks){
        try {
            return await navigator.locks.request('codecraft-playground:' + challengeKey(id), commit)
        } catch (error) {
            if(!(error instanceof DOMException && error.name === 'SecurityError')) throw error
        }
    }
    return commit()
}

export function recordAttempt(id: string, score: number, threshold: number, answers?: SavedAnswer[]) {
    const passed = score >= threshold 
    return update(id, previous => ({
        ...previous,
        attempts: previous.attempts + 1,
        failures: previous.failures + (passed ? 0 : 1),
        firstAttemptPassed: previous.attempts === 0 ? passed : firstTry(previous),
        bestScorePercent: Math.max(previous.bestScorePercent, score),
        completedAt: previous.completedAt ?? (passed ? new Date().toISOString() : undefined)
    }), {score, threshold, answers})
}

export function revealHint(id: string, hintId: string) {
    return update(id, previous => ({
        ...previous, 
        usedHintIds: [...new Set([...previous.usedHintIds, hintId])]
    }))
}