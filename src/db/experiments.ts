import type {Table} from 'dexie'
import {db, localUserId, type SavedPrompt, type SavedWorkflow} from './database'
import {databaseAvailable} from './storage'

type Item = SavedPrompt | SavedWorkflow
export type Experiment = | {kind: 'prompt';content: Pick<SavedPrompt, 'text' | 'draft' | 'mode' | 'exercise'>}
| {kind: 'agents'; content: Pick<SavedWorkflow, 'nodes' | 'edges' | 'activity' | 'viewport'>}

export async function loadExperiment<T extends Item>(table: Table<T, number>, key: string){
    if(!databaseAvailable() || !/^[1-9]\d*$/.test(key) || !Number.isSafeInteger(Number(key))) return null
    const row = await table.get(Number(key))
    return row?.userId === localUserId ? row : null
}

export function saveExperiment(item: Experiment, title: string, original?: Item) {
  const now = new Date().toISOString()
  const common = { title: title.trim(), userId: localUserId, updatedAt: now, createdAt: original?.createdAt ?? now }

  async function write<T extends Item>(table: Table<T, number>, data: T) {
    if (!databaseAvailable() || !common.title) throw new Error('Cannot save experiment')
    return db.transaction('rw', table, async () => {
      if (!original?.id) return { ...data, id: await table.add(data) }

      const current = await table.get(original.id)
      if (current?.userId !== localUserId || current.updatedAt !== original.updatedAt) {
        throw new Error('Experiment changed in another tab')
      }
      const row = { ...data, id: original.id }
      await table.put(row)
      return row
    })
  }

  return item.kind === 'prompt'
    ? write(db.savedPrompts, { ...common, ...item.content })
    : write(db.savedWorkflows, { ...common, ...item.content })

}

export async function dashboardData() {
    if(!databaseAvailable()) return null
    try {
        const [profile, prompts, workflows] = await Promise.all([
            db.userProfile.get(localUserId),
            db.savedPrompts.where('userId')
            .equals(localUserId).toArray(),
            db.savedWorkflows.where('userId').equals(localUserId).toArray(),
        ])
        const summary = (kind: Experiment['kind']) => ({id, title, updatedAt}: Item) => ({kind, id, title, updatedAt})
        const items = [...prompts.map(summary('prompt')), ...workflows.map(summary('agents'))]
        return {name: profile?.displayName ?? "", items: items.sort((a,b) => b.updatedAt.localeCompare(a.updatedAt))}
    } catch {return null}
}


