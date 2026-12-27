import {createContext, useContext} from 'react'
import {Handle, Position, type NodeProps} from '@xyflow/react'
import {Bot, Database, GitBranch, MessageSquareText, Monitor, Play, Wrench} from 'lucide-react'
import {fieldValue, type AgentNode, type Kind, type Run} from '../engine/agentWorkflow'
import {actions as actionLabels} from '../engine/automationChallenge'

export const catalog = {
  trigger: {icon: Play, en:['Trigger', 'Start here'], ar: ['البداية', 'ابدأ من هون'] },
  userInput: {icon: MessageSquareText, en: ['Input', 'Enter a topic'], ar: ['المدخلات', 'أدخل موضوع']},
  model: {icon: Bot, en: ['AI Model', 'Draft a study plan'], ar: ['نموذج الذكاء', 'حضّر خطة دراسة'] },
  memory: {icon: Database, en: ['Memory', 'Keep the last input'], ar: ['الذاكرة', 'احفظ آخر مدخل'] },
    tool: { icon: Wrench, en: ['Tool', 'Preview a reminder'], ar: ['الأداة', 'عاين التذكير'] },
  condition: { icon: GitBranch, en: ['Condition', 'Check for a keyword'], ar: ['الشرط', 'ابحث عن كلمة'] },
  result: { icon: Monitor, en: ['Output', 'Show the result'], ar: ['المخرجات', 'اعرض النتيجة'] },
} satisfies Record<Kind, { icon: typeof Play; en: string[]; ar: string[] }>

export const NodeActions = createContext<{
  ar: boolean
  report?: Run
  executing?: string
  edit: (id: string) => void
  start: (id: string) => void
} | null>(null)

function nodeOf(kind:Kind){
  const {icon: Icon, ...labels} = catalog[kind]
  return function AgentStep({id, data, sourcePosition, targetPosition, isConnectable}: NodeProps<AgentNode>){
    const actions = useContext(NodeActions)
    if(!actions) return null
    const {ar, report, executing, edit, start} = actions
    const [title, help] = ar? labels.ar : labels.en 
    const action = data.action && actionLabels[data.action][ar ? 'ar' : 'en']
    const branch = kind === 'condition'
    const editable = kind === 'userInput' || branch
    const value = fieldValue({data}, ar)
    const preview = report?.visits[id]
    const detail = branch ? (ar ? 'يحتوي على' : 'Contains') + value : editable ? value || (ar? 'فارغ' : 'Empty') : preview || help 
    const yesSide = sourcePosition === Position.Left ?
    Position.Left : Position.Right

    return (
      <div className="agent-step" dir={ar ? 'rtl' : 'ltr'} data-kind={kind} data-active={preview !== undefined} data-executing={executing === id}>
        {kind !== 'trigger' && <Handle type="target" position={targetPosition ?? Position.Top} isConnectable={isConnectable} />}
        <span>
          <Icon size={20} aria-hidden="true"/>
        </span>

        <div className="agent-copy">
          <strong>{action || title}</strong>
          <small title={detail} dir="auto">{detail}</small>
          {(editable || kind === 'trigger') && (
            <button type="button" className="nodrag nopan" disabled={!!executing}
            onClick={event => {
           event.stopPropagation()
           if (editable) edit(id)
            else start(id)
  }}>
          {editable ? (ar ? 'تعديل' : 'Edit') : (ar? 'تشغيل' : 'Run')}
  </button> )}
        </div>

        {branch ? 
        <>
          <Handle id="yes" type="source" position={yesSide} isConnectable={isConnectable} />
          <b className={'agent-port ' + yesSide}>{ar ? 'نعم' : 'Yes'}</b>
          <Handle id="no" type="source" position={Position.Bottom} isConnectable={isConnectable} />
          <b className="agent-port bottom">
            {ar ? 'لا' : 'No'}
          </b>
        </> : kind !== 'result' && <Handle type="source" position={sourcePosition ?? Position.Bottom}
        isConnectable={isConnectable} />  
      }

      </div>
    )

  }
}

export const agentNodeTypes = {
  trigger: nodeOf('trigger'), userInput: nodeOf('userInput'), model: nodeOf('model'),
  memory: nodeOf('memory'), tool: nodeOf('tool'), condition: nodeOf('condition'), result: nodeOf('result')
}