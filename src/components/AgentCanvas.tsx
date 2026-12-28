import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pause, Play, RotateCcw, StepForward, Trash2 } from 'lucide-react'
import {
  ReactFlow, Background, Controls, MiniMap, MarkerType, addEdge, useEdgesState, useNodesState,
  type Edge, type ReactFlowInstance,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import '../styles/agent-canvas.css'
import { AutomationPractice } from './AutomationPractice'
import { actions, challenges, exerciseData, exerciseGraph, exercises, type Activity } from '../engine/automationChallenge'
import { useWorkflowRun } from './useWorkerRun'
import { Button, Input, Modal } from './ui'
import { agentNodeTypes, catalog, NodeActions } from './AgentNodes'
import {
  compactNodes, connectionIssue, kinds, fieldValue, makeNode, starterEdges, starterNodes,
  type Kind, type AgentNode,
} from '../engine/agentWorkflow'

import {db, type SavedWorkflow } from '../db/database'
import {OpenExperiment, SaveExperiment} from './Experiments'

const defaults = { type: 'smoothstep', markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--color-primary)' } }
const fit = { padding: 0.18, maxZoom: 1.15 }

export default function AgentCanvas({preset} : {preset?: Activity}) {
  return <OpenExperiment table={db.savedWorkflows}>
    {saved => <Canvas saved={saved} preset={preset} />} 
    </OpenExperiment>
}

function Canvas({saved, preset}:{saved?: SavedWorkflow; preset?: Activity}) {
  const { i18n } = useTranslation()
  const ar = i18n.resolvedLanguage !== 'en'
  const lang = ar ? 'ar' : 'en'
  const [compact] = useState(() => window.matchMedia('(max-width: 640px)').matches)
  const [activity, setActivity] = useState<Activity>(saved ? saved?.activity ?? 'study' : preset ?? 'study')
  const drafts = useRef(new Map<Activity, { nodes: AgentNode[]; edges: Edge[] }>())
  const initial = compact ? compactNodes : starterNodes
  const [graph] = useState(() => saved ?? (activity === 'study' ?
    {nodes: initial,edges: starterEdges}
    : exerciseGraph(activity, compact)
  ))
  const [nodes, setNodes, onNodesChange] = useNodesState(graph.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(graph.edges)
  const [revision, setRevision] = useState(0)
  const playback = useWorkflowRun()
  const { report, status, busy } = playback
  const latest = report?.steps.at(-1)
  const current = busy ? latest : undefined
  const liveEdge = current && report?.path[report.steps.length - 1]
  const log = useRef<HTMLOListElement>(null)
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [report])
  const flow = useRef<ReactFlowInstance<AgentNode, Edge> | null>(null)
  const board = useRef<HTMLDivElement>(null)
  const activeEdges = new Set(report?.path)
  const serial = useRef(0)
  const [editor, setEditor] = useState<{ id: string; value: string }>()
  const editing = nodes.find(n => n.id === editor?.id)
  const selected = nodes.some(n => n.selected) || edges.some(e => e.selected)
  const trigger = nodes.find(n => n.type === 'trigger' && n.selected) ?? nodes.find(n => n.type === 'trigger')

  function nodeLabel(id: string, kind: Kind) {
    const action = nodes.find(n => n.id === id)?.data.action
    return action ? actions[action][lang] : catalog[kind][lang][0]
  }

  function start(id: string) {
    playback.start(nodes, edges, id, ar)
  }

  function locate(id: string) {
    const node = nodes.find(n => n.id === id)
    if (!node) return
    const instance = flow.current
    void instance?.setCenter(node.position.x + (compact ? 93 : 113), node.position.y + 54, {
      zoom: 1.15, duration: 200,
    })
    board.current?.scrollIntoView({ block: 'center' })
  }

  function edit(id: string) {
    const node = nodes.find(n => n.id === id)
    if(node) setEditor({id, value: fieldValue(node,ar)})
  }

  function add(kind: Kind, general = false) {
    let x = 0, y = 0, index = 0
    do {
      x = compact ? index % 2 * 242 : index % 3 * 286
      y = compact ? Math.floor(index / 2) * 150 : Math.floor(index / 3) * 172
      index++
    } while (nodes.some(n => Math.abs(n.position.x - x) < (compact ? 218 : 250) && Math.abs(n.position.y - y) < 132))
      while (nodes.some(n => n.id === 'custom-' + (serial.current + 1))) serial.current++
    const node = makeNode(kind, 'custom-' + ++serial.current, x, y)
    if (activity !== 'study') node.data = general ? { action: 'general' } : exerciseData(activity, kind)
    setNodes(list => [...list.map(n => ({ ...n, selected: false })), { ...node, selected: true }])
    setEdges(list => list.map(e => ({ ...e, selected: false })))
    playback.clear()
    void flow.current?.setCenter(x + (compact ? 93 : 113), y + 54, { zoom: 1, duration: 220 })
  }

  function loadGraph(next: Activity) {
    if (next !== activity) drafts.current.set(activity, { nodes, edges })
    const graph = (next !== activity ? drafts.current.get(next) : undefined) ??
      (next === 'study' ? { nodes: initial, edges: starterEdges } : exerciseGraph(next, compact))
    setActivity(next)
    setNodes(graph.nodes)
    setEdges(graph.edges)
    playback.reset()
    setRevision(n => n + 1)
  }

  return (
    <section className="agent-lab">
      <label className="grid min-w-0 gap-2 text-sm font-bold">
        {ar ? 'اختار تمرين' : 'Choose an exercise'}
        <select className="cc-field__control w-full min-w-0" disabled={busy} value={activity}
          onChange={event => loadGraph(event.target.value as Activity)}>
          <option value="study">{ar ? 'وكيل الدراسة' : 'Study agent'}</option>
          <optgroup label={ar ? 'تحديات الأتمتة' : 'Automation challenges'}>
            {exercises.map(id => <option key={id} value={id}>{challenges[id].title[lang]}</option>)}
          </optgroup>
        </select>
      </label>
      <div className="agent-toolbar">
        <h2>{activity === 'study' ? (ar ? 'مخطط وكيل الدراسة' : 'Study agent workflow') : challenges[activity].title[lang]}</h2>
        <div className="flex flex-wrap gap-2">
          <SaveExperiment initial={saved} disabled={busy || !nodes.length} item={{
            kind: 'agents', content: {
              activity,
              nodes: nodes.map(({id, type, data, position, sourcePosition, targetPosition}) => 
              ({
                id, type, data, position, sourcePosition, targetPosition
              })), edges: edges.map(edge => ({...edge, selected: false}))
            }
          }}/>
          <Button size="sm" variant="outline" disabled={busy || !selected} onClick={() => {
            void flow.current?.deleteElements({ nodes: nodes.filter(n => n.selected), edges: edges.filter(e => e.selected) })
          }}>
            <Trash2 size={16} />{ar ? 'احذف المحدّد' : 'Delete selected'}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => loadGraph(activity)}><RotateCcw size={16} />{ar ? 'استرجع المثال' : 'Restore example'}</Button>
        </div>
      </div>
      {activity !== 'study' ? (
        <AutomationPractice key={activity + revision} exercise={activity} nodes={nodes} edges={edges}
          ar={ar} busy={busy} trigger={trigger?.id ?? ''} load={index => {
            const initial = challenges[activity].cases[index].input
            setNodes(list => list.map(n => n.type === 'userInput' ? { ...n, data: { initial } } : n))
            playback.reset()
          }} />
      ) : <p className="text-sm">{ar
        ? 'جرّب تشغيل المخطط، وبعدها غيّر المدخلات للرياضيات وشوف أي مسار بيشتغل. المحاكاة محلية وما بتبعت أي تذكير.'
        : 'Run the workflow, then edit Input to “Math” and see which path lights up. This local simulation never sends reminders.'}</p>}
      <div className="agent-palette">
        <strong>{ar ? 'أضف بطاقة' : 'Add node'}</strong>
        {kinds.filter(kind => activity !== 'email' || kind !== 'model').map(kind => {
          const item = catalog[kind]
          const action = activity === 'study' ? undefined : exerciseData(activity, kind).action
          return (
            <Button key={kind} size="sm" variant="outline" disabled={busy} title={action ? actions[action][lang] : item[lang][1]} onClick={() => add(kind)}>
              <item.icon size={16} aria-hidden="true" />{action ? actions[action][lang] : item[lang][0]}
            </Button>
          )
        })}
        {activity === 'email' && <Button size="sm" variant="outline" disabled={busy} onClick={() => add('tool', true)}>
          {actions.general[lang]}
        </Button>}
      </div>
      <div className="agent-runbar">
        {!busy ? (
          <Button size="sm" data-action="run" onClick={() => start(trigger?.id ?? '')}>
            <Play size={16} />{ar ? 'شغّل المحاكاة' : 'Run simulation'}
          </Button>
        ) : <>
          <Button size="sm" data-action="toggle" onClick={playback.toggle}>
            {status === 'paused' ? <Play size={16} /> : <Pause size={16} />}
            {status === 'paused' ? (ar ? 'تابع' : 'Resume') : (ar ? 'إيقاف مؤقت' : 'Pause')}
          </Button>
          {status === 'paused' && (
            <Button size="sm" variant="outline" data-action="step" onClick={playback.advance}>
              <StepForward size={16} />{ar ? 'خطوة' : 'Step'}
            </Button>
          )}
        </>}
        <Button size="sm" variant="ghost" data-action="reset" onClick={playback.reset}
          title={ar ? 'امسح السجل والذاكرة واحتفظ بالمخطط' : 'Clear the log and memory while keeping the graph'}>
          <RotateCcw size={16} />{ar ? 'إعادة ضبط' : 'Reset run'}
        </Button>
      </div>
      <div role="status" aria-atomic="true">
        {report && <div className="agent-result" data-error={!!report.error} data-status={status}>
          {current ? <>
            <strong>
              {status === 'paused' ? (ar ? 'متوقّف مؤقتاً' : 'Paused') : (ar ? 'قيد التنفيذ' : 'Running')}
              {' · '}{report.steps.length}. {nodeLabel(current.id, current.kind)}
              {current.branch && ' · ' + (current.branch === 'yes' ? (ar ? 'نعم' : 'Yes') : (ar ? 'لا' : 'No'))}
            </strong>
            <p dir="auto">{current.kind === 'trigger' ? (ar ? 'بدأ التنفيذ' : 'Workflow started') : current.output || '—'}</p>
          </> : <>
            <strong>{report.error ? (ar ? 'توقّف المسار' : 'Workflow stopped') : (ar ? 'النتيجة' : 'Result')}</strong>
            <p dir="auto">{report.error ?? report.output}</p>
            {report.problemNode && <Button variant="outline" size="sm" className="mt-2"
              onClick={() => locate(report.problemNode!)}>
              {ar ? 'ورجيني البطاقة' : 'Locate node'}
            </Button>}
            {report.outside > 0 && <small>{ar ? 'بطاقات خارج مسار البداية المختارة' : 'Nodes outside this trigger’s workflow'} · {report.outside}</small>}
          </>}
        </div>}
      </div>
      <div ref={board} className="agent-board" data-compact={compact} dir="ltr">
        <NodeActions.Provider value={{ ar, report, edit, start, executing: current?.id }}>
          <ReactFlow<AgentNode, Edge>
            key={revision} onInit={instance => { flow.current = instance }}
            nodeTypes={agentNodeTypes}
            nodes={report?.problemNode ? nodes.map(n => n.id === report.problemNode
              ? { ...n, style: { outline: '3px solid var(--color-error)', borderRadius: 16 } } : n) : nodes}
            edges={edges.map(e => activeEdges.has(e.id) ? {
              ...e, animated: e.id === liveEdge && status === 'running',
              className: e.id === liveEdge ? 'agent-current' : 'agent-live',
            } : e)}
            onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
            onDelete={({ nodes: removed }) => {
              for (const n of removed) playback.forget(n.id)
              playback.clear()
            }}
            onConnect={connection => {
              if (busy) return
              const issue = connectionIssue(nodes, edges, connection, ar)
              if (issue) {
                playback.clear(issue)
                return
              }
              setEdges(list => addEdge(connection, list.filter(e =>
                e.source !== connection.source || (e.sourceHandle ?? null) !== connection.sourceHandle)))
              playback.clear()
            }}
            defaultEdgeOptions={defaults} nodesDraggable={!busy} nodesConnectable={!busy} connectOnClick={!busy}
            panOnDrag zoomOnScroll zoomOnPinch fitView fitViewOptions={compact ? { padding: .1 } : fit} minZoom={0.2} maxZoom={2.5}
            deleteKeyCode={editor || busy ? null : ['Backspace', 'Delete']}
            ariaLabelConfig={ar ? {
              'controls.ariaLabel': 'التنقّل في المخطط', 'controls.zoomIn.ariaLabel': 'تكبير',
              'controls.zoomOut.ariaLabel': 'تصغير', 'controls.fitView.ariaLabel': 'عرض المخطط بالكامل',
            } : undefined}>
            <Background gap={22} size={1.4} color="var(--color-outline-variant)" />
            <Controls showInteractive={false} fitViewOptions={fit} />
            <MiniMap pannable zoomable ariaLabel={ar ? 'خريطة مصغّرة' : 'Workflow overview'}
              nodeColor="var(--color-primary)" style={{ width: 110, height: 72 }} />
          </ReactFlow>
        </NodeActions.Provider>
      </div>
      <section className="agent-log" data-trace="">
        <header>
          <h3>{ar ? 'سجل التنفيذ' : 'Workflow log'}</h3>
          <span>{ar ? 'الخطوات' : 'Steps'} · {report?.steps.length ?? 0}</span>
        </header>
        {!report && <p>{ar ? 'شغّل المخطط لتشوف شو استلمت كل بطاقة وشو مرّرت للبطاقة التالية.' : 'Run the workflow to see what each node receives and passes on.'}</p>}
        <ol ref={log} tabIndex={0} aria-label={ar ? 'خطوات التنفيذ' : 'Execution steps'}>
          {report?.steps.map((step, index) => (
            <li key={step.id} aria-current={current?.id === step.id ? 'step' : undefined}>
              <button type="button" title={ar ? 'اعرض البطاقة' : 'Locate node'} onClick={() => locate(step.id)}>
                {index + 1}. {nodeLabel(step.id, step.kind)}
                {step.branch && ' · ' + (step.branch === 'yes' ? (ar ? 'نعم' : 'Yes') : (ar ? 'لا' : 'No'))}
              </button>
              {step.kind === 'trigger' ? <p>{ar ? 'بدأ التنفيذ' : 'Started workflow'}</p> : <>
                <p>{ar ? 'النص الوارد' : 'Received'} · <bdi>{step.input || '—'}</bdi></p>
                <p>{ar ? 'الناتج' : 'Produced'} · <bdi>{step.output || '—'}</bdi></p>
              </>}
            </li>
          ))}
        </ol>
        {report?.error && <p className="text-error">{report.error}</p>}
      </section>
      <small>{ar ? 'البطاقات' : 'Nodes'} {nodes.length} · {ar ? 'الروابط' : 'Connections'} {edges.length}</small>
      <p className="text-sm">{ar
        ? 'اسحب البطاقات لترتيبها. وصّل النقاط بالسحب أو بلمستين. لكل مخرج وجهة وحدة، والتوصيل من جديد بيستبدل الرابط السابق. إعادة الضبط بتمسح السجل والذاكرة وبتحافظ على المخطط.'
        : 'Drag cards to move them. Drag or tap two ports to connect. Each exit has one destination, so reconnecting replaces that link. Reset run clears the log and memory while keeping your graph.'}</p>
      {editor && editing && (
        <Modal open onClose={() => setEditor(undefined)} closeLabel={ar ? 'إغلاق' : 'Close'}
          title={catalog[editing.type][lang][0]}>
          <form className="grid gap-4" onSubmit={event => {
            event.preventDefault()
            setNodes(list => list.map(n => n.id === editor.id ? { ...n, data: { ...n.data, value: editor.value } } : n))
            playback.clear()
            setEditor(undefined)
          }}>
            <Input autoFocus dir="auto" maxLength={180} value={editor.value}
              label={editing.type === 'condition' ? (ar ? 'كلمة ضمن النص' : 'Text contains') : (ar ? 'نص المدخلات' : 'Input text')}
              description={editing.type === 'condition'
                ? (ar ? 'إذا لقاها، بياخد مسار نعم. غير هيك بياخد مسار لا.' : 'A match follows Yes. Otherwise the workflow follows No.')
                : activity !== 'study' ? (ar ? 'عدّل المثال للمحاكاة. الاختبار بيستخدم الحالات الثلاث الأصلية.' : 'Edit this sample for simulation. Checking uses the three original cases.')
                : (ar ? 'اتركه فارغ لاسترجاع آخر موضوع من بطاقة الذاكرة.' : 'Leave blank to reuse the last topic stored by Memory.')}
              onChange={event => setEditor({ ...editor, value: event.target.value })} />
            <Button type="submit" disabled={editing.type === 'condition' && !editor.value.trim()}>{ar ? 'حفظ' : 'Save'}</Button>
          </form>
        </Modal>
      )}
    </section>
  )
}
