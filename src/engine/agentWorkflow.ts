import { previewAction, type Action, type Copy } from './automationChallenge'
import { Position, type Edge, type Node } from '@xyflow/react'

export const kinds = ['trigger', 'userInput', 'memory', 'model', 'tool', 'condition', 'result'] as const
export type Kind = typeof kinds[number]
export type AgentNode = Node<{ value?: string; initial?: Copy; action?: Action }, Kind> & { type: Kind }
export type Memory = Record<string, string>
export type Step = {
  id: string
  kind: Kind
  input: string
  output: string
  branch?: 'yes' | 'no'
}
export type Run = {
  steps: Step[]
  problemNode?: string
  outside: number
  visits: Record<string, string>
  path: string[]
  memory: Memory
  error?: string
  output?: string
}

export function fieldValue(node: Pick<AgentNode, 'data'>, ar: boolean) {
  return node.data.value ?? node.data.initial?.[ar ? 'ar' : 'en'] ?? (ar ? 'الأحياء' : 'Biology')
}

const { Top, Left, Right, Bottom } = Position
export function makeNode(type: Kind, id: string, x: number, y: number): AgentNode {
  return { id, type, data: {}, position: { x, y }, targetPosition: Top, sourcePosition: Bottom }
}

// Wrap the starter workflow onto three rows. New nodes default to vertical wiring.
export const starterNodes: AgentNode[] = [
  { ...makeNode('trigger', 'start', 0, 0), sourcePosition: Right },
  { ...makeNode('userInput', 'topic', 286, 0), targetPosition: Left, sourcePosition: Right },
  { ...makeNode('memory', 'context', 572, 0), targetPosition: Left },
  { ...makeNode('condition', 'check', 572, 172), sourcePosition: Left },
  { ...makeNode('model', 'plan', 286, 172), targetPosition: Right, sourcePosition: Left },
  { ...makeNode('tool', 'remind', 0, 172), targetPosition: Right },
  makeNode('result', 'scheduled', 0, 344),
  makeNode('result', 'other', 572, 344),
]
export const compactNodes: AgentNode[] = [
  { ...makeNode('trigger', 'start', 0, 0), sourcePosition: Right },
  { ...makeNode('userInput', 'topic', 242, 0), targetPosition: Left },
  makeNode('memory', 'context', 242, 150),
  { ...makeNode('condition', 'check', 242, 300), sourcePosition: Left },
  { ...makeNode('model', 'plan', 0, 300), targetPosition: Right },
  makeNode('tool', 'remind', 0, 450),
  makeNode('result', 'scheduled', 0, 600),
  makeNode('result', 'other', 242, 450),
]
const link = (source: string, target: string, sourceHandle?: string): Edge =>
  ({ id: source + '-' + target, source, target, sourceHandle })
export const starterEdges = [
  link('start', 'topic'), link('topic', 'context'), link('context', 'check'),
  link('check', 'plan', 'yes'), link('check', 'other', 'no'),
  link('plan', 'remind'), link('remind', 'scheduled'),
]

type Wire = Pick<Edge, 'source' | 'target' | 'sourceHandle' | 'targetHandle'>
type Issue = { error: string; problemNode?: string }
type Plan = {
  byId: Map<string, AgentNode>
  exits: Map<string, Map<string, Edge>>
  outside: number
}

function portIssue(from: AgentNode, to: AgentNode, wire: Wire, ar: boolean): string | undefined {
  if (from.id === to.id) return ar ? 'اختار بطاقة تانية للتوصيل.' : 'Connect to a different node.'
  if (from.type === 'result' || to.type === 'trigger' || wire.targetHandle != null) {
    return ar ? 'وصّل مخرج بمدخل صالح.' : 'Connect an output port to a valid input port.'
  }
  const port = wire.sourceHandle
  if (from.type === 'condition' ? port !== 'yes' && port !== 'no' : port != null) {
    return ar ? 'تأكّد من مخرج البطاقة. الشرط إله مخرج نعم ومخرج لا.' : 'Check the source port. A Condition has Yes and No exits.'
  }
}

// Test a proposed wire before replacing the existing connection on that port.
export function connectionIssue(nodes: AgentNode[], edges: Edge[], wire: Wire, ar: boolean): Issue | undefined {
  const from = nodes.find(n => n.id === wire.source)
  const to = nodes.find(n => n.id === wire.target)
  if (!from || !to) return { error: ar ? 'أحد طرفي الرابط مفقود.' : 'One end of the connection is missing.' }
  const error = portIssue(from, to, wire, ar)
  if (error) return { error, problemNode: from.id }
  const adjacent = new Map<string, string[]>()
  for (const e of edges) {
    if (!adjacent.has(e.source)) adjacent.set(e.source, [])
    adjacent.get(e.source)!.push(e.target)
  }
  const reachable = new Set([to.id])
  for (const id of reachable) {
    if (id === from.id) return {
      problemNode: id,
      error: ar ? 'هالرابط بيعمل حلقة. اختار وجهة تانية.' : 'That connection would create a loop. Choose another destination.',
    }
    for (const next of adjacent.get(id) ?? []) reachable.add(next)
  }
}

// Validate both possible branches before running either. Separate draft nodes
// may remain on the canvas while the selected trigger runs.
export function validateWorkflow(nodes: AgentNode[], edges: Edge[], start: string, ar: boolean): Plan | Issue {
  const byId = new Map<string, AgentNode>()
  const exits = new Map<string, Map<string, Edge>>()
  for (const n of nodes) {
    if (!n.id || byId.has(n.id) || !kinds.includes(n.type) || !n.data ||
        (n.data.value !== undefined && typeof n.data.value !== 'string')) {
      return { error: ar ? 'بطاقة غير صالحة أو معرّف مكرّر. أعد إنشاء البطاقة.' : 'Invalid node or duplicate ID. Recreate the node.' }
    }
    byId.set(n.id, n)
    exits.set(n.id, new Map())
  }
  if (byId.get(start)?.type !== 'trigger') {
    return { error: ar ? 'أضف بطاقة بداية وشغّل المخطط منها.' : 'Add a Trigger and start the workflow there.' }
  }
  const edgeIds = new Set<string>()
  for (const edge of edges) {
    const from = byId.get(edge.source)
    const to = byId.get(edge.target)
    if (!from || !to || !edge.id || edgeIds.has(edge.id)) {
      return { error: ar ? 'رابط مكرّر أو طرف مفقود. احذف الرابط ووصّله من جديد.' : 'Duplicate link ID or missing endpoint. Remove and reconnect the link.' }
    }
    edgeIds.add(edge.id)
    const error = portIssue(from, to, edge, ar)
    if (error) return { error, problemNode: from.id }
    const ports = exits.get(from.id)!
    const port = edge.sourceHandle ?? ''
    if (ports.has(port)) return {
      problemNode: from.id,
      error: ar ? 'خلي لكل مخرج وجهة وحدة.' : 'Keep only one destination per exit.'
    }
    ports.set(port, edge)
  }

  // Kahn's algorithm counts only incoming edges from this trigger's graph.
  // Two branches that merge at a shared node are valid.
  const degrees = new Map([[start, 0]])
  for (const id of degrees.keys()) {
    const node = byId.get(id)!
    const ports = exits.get(id)!
    if (node.type === 'condition') {
      if (!fieldValue(node, ar).trim()) return { problemNode: id, error: ar ? 'اكتب كلمة للشرط.' : 'Enter a keyword for the Condition.' }
      for (const key of ['yes', 'no']) {
        if (!ports.has(key)) return {
          problemNode: id,
          error: ar ? 'وصّل فرع «' + (key === 'yes' ? 'نعم' : 'لا') + '» ببطاقة تانية.'
            : 'Connect the ' + (key === 'yes' ? 'Yes' : 'No') + ' branch to another node.'
        }
      }
    } else if (node.type !== 'result' && !ports.size) {
      return { problemNode: id, error: ar ? 'وصّل هالبطاقة بخطوة تانية أو ببطاقة مخرجات.' : 'Connect this node to another step or an Output.' }
    }
    for (const { target } of ports.values()) degrees.set(target, (degrees.get(target) ?? 0) + 1)
  }
  const order = [start]
  for (let i = 0; i < order.length; i++) {
    for (const { target } of exits.get(order[i])!.values()) {
      const remaining = degrees.get(target)! - 1
      degrees.set(target, remaining)
      if (!remaining) order.push(target)
    }
  }
  if (order.length !== degrees.size || degrees.get(start) !== 0) {
    return {
      error: ar ? 'في حلقة بالمخطط. افصل الرابط اللي بيرجّعك لخطوة سابقة.' : 'Loop detected. Remove the link that returns to an earlier step.',
      problemNode: [...degrees].find(([, degree]) => degree > 0)?.[0],
    }
  }
  return { byId, exits, outside: nodes.length - order.length }
}

export type Frame = { step: Step; preview: string; edge?: string }

// One call to next() processes one node. Dropping the iterator cancels the
// remaining work without publishing any pending memory writes.
export function* executeWorkflow(
  nodes: AgentNode[], edges: Edge[], start: string, saved: Memory, ar: boolean,
): Generator<Frame, Run, void> {
  const run: Run = { visits: Object.create(null), steps: [], path: [], memory: saved, outside: 0 }
  const plan = validateWorkflow(nodes, edges, start, ar)
  if ('error' in plan) return { ...run, ...plan }
  run.outside = plan.outside
  // Only commit writes if the selected path reaches a nonempty Output.
  const pending: Memory = Object.assign(Object.create(null), saved)
  let current = start
  let text = ''
  const stop = (error: string): Run => ({ ...run, error, problemNode: current })

  // Even a malformed route cannot execute more steps than there are nodes.
  for (let i = 0; i < nodes.length; i++) {
    const node = plan.byId.get(current)!
    const input = text
    let branch: Step['branch']
    if (!text && ['condition', 'model', 'tool', 'result'].includes(node.type)) {
      return stop(ar ? 'ما وصل نص. وصّل مدخلات فيها نص أو ذاكرة محفوظة قبل هالخطوة.' : 'No text arrived. Supply an Input or populated Memory before this step.')
    }
    switch (node.type) {
      case 'trigger':
        break
      case 'userInput':
        text = fieldValue(node, ar).trim()
        break
      case 'memory':
        if (text) pending[current] = text
        else text = pending[current] ?? ''
        if (!text) return stop(ar ? 'الذاكرة فارغة. أدخل نص أولاً.' : 'Memory is empty. Supply input first.')
        break
      case 'condition':
        branch = text.toLowerCase().includes(fieldValue(node, ar).trim().toLowerCase()) ? 'yes' : 'no'
        break
      case 'model':
        text = node.data.action ? previewAction(node.data.action, text, ar) : ar ? 'راجع «' + text + '» لمدة ١٥ دقيقة، وبعدها جاوب على ٣ أسئلة.' : 'Review “' + text + '” for 15 minutes, then answer three questions.'
        break
      case 'tool':
        text = node.data.action ? previewAction(node.data.action, text, ar) : (ar ? 'معاينة تذكير للمساء — ' : 'Evening reminder preview — ') + text
        break
      case 'result':
        run.output = text
        run.memory = { ...pending }
        break
    }
    const step = { id: current, kind: node.type, input, output: text, branch }
    run.steps.push(step)
    run.visits[current] = branch ? (branch === 'yes' ? (ar ? 'نعم' : 'Yes') : (ar ? 'لا' : 'No')) : text
    if (node.type === 'result') {
      yield { step, preview: text }
      return run
    }
    const next = plan.exits.get(current)!.get(branch ?? '')
    if (!next) return stop(ar ? 'وصّل المخرج المفتوح.' : 'Connect the open port.')
    run.path.push(next.id)
    yield { step, preview: run.visits[current], edge: next.id }
    current = next.target
  }
  return stop(ar ? 'توقّف التنفيذ عند حدّ الخطوات. راجع الروابط.' : 'Execution reached the step limit. Check the links.')
}

// Preserve the synchronous entry point for callers that only need the result.
export function simulate(...args: Parameters<typeof executeWorkflow>): Run {
  const execution = executeWorkflow(...args)
  let frame = execution.next()
  while (!frame.done) frame = execution.next()
  return frame.value
}
