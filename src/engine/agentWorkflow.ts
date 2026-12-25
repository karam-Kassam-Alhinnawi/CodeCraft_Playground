import { Position, type Edge, type Node } from '@xyflow/react'

export const kinds = ['trigger', 'userInput', 'memory', 'model', 'tool', 'condition', 'result'] as const
export type Kind = typeof kinds[number]
export type AgentNode = Node<{ value?: string }, Kind> & { type: Kind }
export type Memory = Record<string, string>
export type Run = {
  visits: Record<string, string>
  path: string[]
  memory: Memory
  error?: string
  output?: string
}

export function fieldValue(node: Pick<AgentNode, 'data'>, ar: boolean) {
  return node.data.value ?? (ar ? 'الأحياء' : 'Biology')
}

const { Top, Left, Right, Bottom } = Position
export function makeNode(type: Kind, id: string, x: number, y: number): AgentNode {
  return { id, type, data: {}, position: { x, y }, targetPosition: Top, sourcePosition: Bottom }
}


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

export function simulate(nodes: AgentNode[], edges: Edge[], start: string, saved: Memory, ar: boolean): Run {
  const run: Run = { memory: { ...saved }, visits: {}, path: [] }
  const seen = new Set<string>()
  let current = start
  let text = ''
  while (true) {
    const node = nodes.find(n => n.id === current)
    if (!node || (!seen.size && node.type !== 'trigger')) {
      return { ...run, error: ar ? 'أضف بطاقة بداية.' : 'Add a Trigger to start.' }
    }

    if (seen.has(current)) return { ...run, error: ar ? 'المسار فيه حلقة. افصل الرابط المتكرّر.' : 'Loop detected. Disconnect the returning edge.' }
    seen.add(current)
    let branch: string | undefined
    switch (node.type) {
      case 'trigger':
        break
      case 'userInput':
        text = fieldValue(node, ar).trim()
        break
      case 'memory':
        if (text) run.memory[current] = text
        else text = run.memory[current] ?? ''
        if (!text) return { ...run, error: ar ? 'الذاكرة فارغة. أدخل نص أولاً.' : 'Memory is empty. Supply input first.' }
        break
      case 'condition': {
        const keyword = fieldValue(node, ar).trim().toLowerCase()
        if (!keyword) return { ...run, error: ar ? 'اكتب كلمة للشرط.' : 'Enter a keyword for the condition.' }
        branch = text.toLowerCase().includes(keyword) ? 'yes' : 'no'
        break
      }
      case 'model':
        if (text) text = ar ? 'راجع «' + text + '» لمدة ١٥ دقيقة، وبعدها جاوب على ٣ أسئلة.' : 'Review “' + text + '” for 15 minutes, then answer three questions.'
        break
      case 'tool':
        if (text) text = (ar ? 'معاينة تذكير للمساء — ' : 'Evening reminder preview — ') + text
        break
      case 'result':
        if (!text) return { ...run, error: ar ? 'ما وصل نص للمخرجات. أضف مدخلات.' : 'No result to display. Add input.' }
        run.visits[current] = text
        run.output = text
        return run
    }
    run.visits[current] = branch ? (branch === 'yes' ? (ar ? 'نعم' : 'Yes') : (ar ? 'لا' : 'No')) : text
    const next = edges.find(e => e.source === current && (e.sourceHandle ?? undefined) === branch)
    if (!next) return { ...run, error: ar ? 'وصّل المخرج المفتوح بآخر بطاقة مفعّلة.' : 'Connect the open port on the last highlighted node.' }
    run.path.push(next.id)
    current = next.target
  }
}
