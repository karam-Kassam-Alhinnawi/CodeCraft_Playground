import {z} from 'zod'
import type {Question, TextField, UserProgress} from '../types/learning'

type Response = Question['response']

export function normalize(value: string){
    return value.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu, '')
    .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
    .replace(/[\u0640\u064b-\u065f]/g,"")
}

export function matches(field: TextField, value: string){
    return field.accepted.some(answer => normalize(answer) === normalize(value))
}

export function initial(response: Response){
    if(response.kind === 'ordering') return response.items.map(item => item.id)
    if(response.kind === 'structured-text') return response.fields.map(() =>"")
        return [] as string[] 
}

export function grade(response: Response, values: readonly string[]){
    switch(response.kind){
        case 'single-choice':
            return values.length === 1 && values[0] === response.correctAnswerId
        case 'multiple-choice':
            return values.length === response.correctAnswerIds.length && 
            response.correctAnswerIds.every(id => values.includes(id))
        case 'ordering': 
          return values.length === response.correctOrder.length &&
          response.correctOrder.every((id, i) => values[i] === id)
        case 'structured-text':
            return values.length === response.fields.length && 
            response.fields.every((field, i) => matches(field, values[i]))
        case 'free-text':
            return false
    }
}

const saved = z.object({
    attempts: z.number().int().nonnegative(),
    failures: z.number().int().nonnegative(),
    bestScorePercent: z.number().min(0).max(100),
    usedHintIds: z.array(z.string()),
    completedAt: z.iso.datetime().optional(),
}) satisfies z.ZodType<NonNullable<UserProgress['challenges'][string]>>

type Progress = z.infer<typeof saved>
const memory = new Map<string, Progress>()
const keyFor = (id: string) => 'codecraft-playground:challenge:' + id;

export function readProgress(id: string):Progress & {temporary: boolean}{
    const local = memory.get(id)
    if(local) return {...local, temporary: true}
    const empty = {attempts: 0, failures: 0, bestScorePercent: 0, usedHintIds: []}
    try{
        const raw = localStorage.getItem(keyFor(id))
        const result = raw && saved.safeParse(JSON.parse(raw))
        if(result && result.success) return {...result.data, temporary: false}
       return {...empty, temporary: false}
    } catch {
        return {...empty, temporary: true}
    }
}

async function update(id: string, apply: (progress, Progress) => Progress){
    function commit(){
        const previous = readProgress(id)
        const next = saved.parse(apply(previous))
        try{
            localStorage.setItem(keyFor(id), JSON.stringify(next))
            memory.delete(id)
        } catch {
            memory.set(id, next)
        }
        return{
            progress: {...next, temporary: memory.has(id)},
            firstPass: !previous.completedAt && Boolean(next.completedAt),
        }
    }
    if(typeof navigator !== 'undefined' && navigator.locks){
        try{
            return await navigator.locks.request(keyFor(id), commit)
        } catch (error){
            if (!(error instanceof DOMException && error.name === 'Security Error')) throw error
        }
    }
    return commit()
}

export function recordAttempt(id: string, score: number, threshold: number){
    const passed = score >= threshold 
    return update(id, previous => ({
        ...previous,
        attempts: previous.attempts + 1,
        failures: previous.failures + (passed ? 0 : 1),
        bestScorePercent: Math.max(previous.bestScorePercent, score),
        completedAt: previous.completedAt ?? (passed? new Date().toISOString() : undefined),
    }))
}

export function revealHint(id: string, hintId: string){
    return update(id, previous => ({
        ...previous, 
        usedHintIds: [...new Set([...previous.usedHintIds, hintId])]
    }))
}