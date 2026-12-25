import { scenarios } from '../data/contextScenarios'
export type ContextId = 'requirements' | 'company' | 'brand' | 'example' | 'feedback' | 'irrelevant' | 'conflict'
export interface ContextExercise {
  required: readonly ContextId[]
  irrelevant: readonly ContextId[]
  conflicts: readonly ContextId[]
  first: ContextId
  taskCards: readonly ContextId[]
}

export const workshop = {
  announcement: {
    required: ['requirements', 'company'],
    irrelevant: ['irrelevant'],
    conflicts: ['conflict'],
    first: 'requirements',
    taskCards: ['brand'],
  },
  reassurance: {
    required: ['requirements', 'company'],
    irrelevant: ['irrelevant', 'example'],
    conflicts: ['conflict'],
    first: 'feedback',
    taskCards: ['feedback'],
  },
  voice: {
    required: ['requirements', 'brand'],
    irrelevant: ['irrelevant', 'feedback'],
    conflicts: ['conflict'],
    first: 'brand',
    taskCards: ['example'],
  },
} as const satisfies Record<string, ContextExercise>

export const exercises = {
  ...workshop,
  agency: scenarios.agency.rules,
  research: scenarios.research.rules,
  website: scenarios.website.rules,
  support: scenarios.support.rules,
  social: scenarios.social.rules,
}
export type ExerciseId = keyof typeof exercises

export function evaluateContext(
  rules: ContextExercise, selected: readonly ContextId[], flagged: readonly ContextId[],
  used: number | undefined, capacity: number,
) {
  const included = new Set(selected)
  const marked = new Set(flagged)
  const missing = rules.required.filter(id => !included.has(id))
  const irrelevant = rules.irrelevant.filter(id => included.has(id))
  const unmarked = rules.conflicts.filter(id => !marked.has(id))
  const mistaken = [...marked].filter(id => !rules.conflicts.includes(id))
  const retained = rules.conflicts.filter(id => included.has(id))
  const taskMissing = rules.taskCards.filter(id => !included.has(id))
  const wrongOrder = selected[0] !== rules.first
  const ready = used !== undefined && Number.isSafeInteger(used) && used >= 0 &&
    Number.isSafeInteger(capacity) && capacity > 0
  const checks = {
    required: !missing.length,
    relevant: !irrelevant.length,
    budget: ready && used! <= capacity,
    conflict: !unmarked.length && !mistaken.length && !retained.length,
    task: !wrongOrder && !taskMissing.length,
  }
  const passed = ready && Object.values(checks).every(Boolean)
  return { checks, ready, passed, missing, irrelevant, unmarked, mistaken, retained, taskMissing, wrongOrder }
}
