import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Bot, ClipboardCheck, MessageSquareText, RotateCcw, Unlink } from 'lucide-react'
import {
  ReactFlow, Background, Controls, MiniMap, Handle, Position, MarkerType,
  addEdge, useEdgesState, useNodesState, type Node, type NodeProps, type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import '../styles/agent-canvas.css'
import { Button } from './ui'

const steps = {
  request: { icon: MessageSquareText, en: ['Request', 'Plan my study week'], ar: ['الطلب', 'رتّب لي أسبوع الدراسة'] },
  agent: { icon: Bot, en: ['Study agent', 'Draft a schedule'], ar: ['وكيل الدراسة', 'حضّر جدول مبدئي'] },
  review: { icon: ClipboardCheck, en: ['Review', 'Ask for my approval'], ar: ['المراجعة', 'اطلب موافقتي'] },
}
type Step = keyof typeof steps
type StepNode = Node<{ step: Step }, 'step'>

function WorkflowStep({ data, isConnectable }: NodeProps<StepNode>) {
  const { i18n } = useTranslation()
  const ar = i18n.resolvedLanguage !== 'en'
  const step = steps[data.step]
  const [title, detail] = ar ? step.ar : step.en
  return (
    <div className="agent-step" dir={ar ? 'rtl' : 'ltr'}>
      {data.step !== 'request' && <Handle type="target" position={Position.Top} isConnectable={isConnectable} />}

      <span><step.icon size={20} aria-hidden="true" /></span>
      <div><strong>{title}</strong><small>{detail}</small></div>
      {data.step !== 'review' && <Handle type="source" position={Position.Bottom} isConnectable={isConnectable} />}
    </div>
  )
}

const nodeTypes = { step: WorkflowStep }
const initialNodes: StepNode[] = (Object.keys(steps) as Step[]).map((step, index) => ({
  id: step, type: 'step', position: { x: 0, y: index * 160 }, data: { step },
}))
const initialEdges: Edge[] = [{ id: 'request-agent', source: 'request', target: 'agent' }]
const defaults = { type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--color-primary)' } }
const fit = { padding: 0.24, maxZoom: 1.15 }

export default function AgentCanvas() {
  const { t, i18n } = useTranslation()
  const ar = i18n.resolvedLanguage !== 'en'
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  const [revision, setRevision] = useState(0)
  const selected = edges.some(edge => edge.selected)
  function reset() {
    setNodes(initialNodes)
    setEdges(initialEdges)
    setRevision(n => n + 1)
  }

  return (
    <section className="agent-lab">
      <div className="agent-toolbar">
        <h2>{ar ? 'مخطط وكيل الدراسة' : 'Study agent workflow'}</h2>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={!selected}
            onClick={() => setEdges(list => list.filter(edge => !edge.selected))}>
            <Unlink size={16} />{ar ? 'افصل الرابط' : 'Disconnect'}
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}><RotateCcw size={16} />{t('editor.reset')}</Button>
        </div>
      </div>
      <p className="text-sm">{ar
        ? 'اسحب البطاقات لترتّبها. وصّل النقطة أسفل وكيل الدراسة بالنقطة أعلى المراجعة بالسحب أو بالضغط على النقطتين. اسحب الخلفية للتنقّل.'
        : 'Drag cards to arrange them. Connect the bottom dot of Study agent to the top dot of Review by dragging or tapping both dots. Drag the background to pan.'}</p>
      <div className="agent-board" dir="ltr">
        <ReactFlow<StepNode, Edge>
          key={revision} nodeTypes={nodeTypes} nodes={nodes} edges={edges}
          onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
          onConnect={connection => setEdges(list => addEdge(connection, list))}
          isValidConnection={({ source, target }) => source !== target}
          defaultEdgeOptions={defaults} nodesDraggable nodesConnectable connectOnClick
          panOnDrag zoomOnScroll zoomOnPinch fitView fitViewOptions={fit} minZoom={0.25} maxZoom={2.5}
          deleteKeyCode={['Backspace', 'Delete']}
          ariaLabelConfig={ar ? {
            'controls.ariaLabel': 'التنقّل في المخطط',
            'controls.zoomIn.ariaLabel': 'تكبير',
            'controls.zoomOut.ariaLabel': 'تصغير',
            'controls.fitView.ariaLabel': 'عرض المخطط بالكامل',
          } : undefined}>
          <Background gap={22} size={1.4} color="var(--color-outline-variant)" />
          <Controls showInteractive={false} fitViewOptions={fit} />

          <MiniMap pannable zoomable ariaLabel={ar ? 'خريطة مصغّرة' : 'Workflow overview'}
            nodeColor="var(--color-primary)" style={{ width: 130, height: 92 }} />
        </ReactFlow>
      </div>
      <small role="status">{ar ? 'عدد البطاقات' : 'Nodes'} {nodes.length} · {ar ? 'عدد الروابط' : 'Connections'} {edges.length}</small>
    </section>
  )
}
