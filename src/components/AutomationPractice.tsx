import {useState} from 'react'
import type {Edge} from '@xyflow/react'
import {actions, challenges, type Exercise} from '../engine/automationChallenge'
import {simulate, type AgentNode} from '../engine/agentWorkflow'
import {readProgress, recordAttempt} from '../engine/verification'
import {Button, Card} from './ui'

interface Props {
    exercise: Exercise
    nodes: AgentNode[]
    edges: Edge[]
    trigger: string
    ar: boolean
    busy: boolean
    load: (index: number) => void
}

export function evaluateCases({exercise, nodes, edges, trigger, ar}: Omit<Props, 'busy' | 'load'>) {
    const lang = ar ? 'ar' : 'en'
    const byId = new Map(nodes.map(node => [node.id, node]))
    return challenges[exercise].cases.map(test => {
        const input = test.input[lang] 
        const graph = nodes.map(n => n.type === 'userInput' ? {...n, data: {...n.data, value: input}}: n)
        const result = simulate(graph, edges, trigger, {}, ar)
        const applied = result.steps.filter(step => step.kind === 'model' || step.kind === 'tool')
        const branch = result.steps.find(step => step.kind === 'condition')?.branch 
        const correctActions = applied.length === test.expected.length && 
        applied.every((step, i) => byId.get(step.id)?.data.action === test.expected[i] && 
        step.input === (i === 0 ? input : applied[i-1].output)
    )

    const passed = !result.error && branch === test.branch && correctActions && 
    result.output === applied.at(-1)?.output && result.output?.includes(input) === true
    const expected = test.expected.map(action => actions[action][lang]).join(ar ? 'ثم' : '->')
    
    const feedback = result.error ?? (branch !== test.branch
        ? (ar ? 'راجع كلمة الشرط والمسار اللي اختاره' : 'Check the keyword and the selected branch')

        : (ar ? 'راجع ترتيب البطاقات وتأكد إنّ الناتج وصل للمخرجات' : 
            'Check the action order and pass the final result to Output.'
        ) )

        return {input, expected, passed, output: result.output, feedback}

    })
}

export function AutomationPractice(props: Props) {
    const {exercise, nodes, edges, trigger, ar, busy, load} = props
    const lang = ar ? 'ar' : 'en'
    const task = challenges[exercise]
    const key = 'agent-' + exercise
    const [progress, setProgress] = useState(() => readProgress(key))
    const [checked, setChecked] = useState<string>()
    const [saving, setSaving]= useState(false)
    const [hint, setHint] = useState(false)
    const signature = JSON.stringify([ar, trigger, nodes.map(n => [n.type,n.data]),
    edges.map(e => [e.source, e.sourceHandle, e.target, e.targetHandle])])

    const visible = signature === checked 
    const results = visible ? evaluateCases(props) : []
    const passed = results.filter(r=>r.passed).length 
    async function check() {
        if(busy || saving || visible) return
        const tests = evaluateCases(props)
        const score = Math.round(100 * tests.filter(t => t.passed).length / tests.length)
        setSaving(true)
        try {
            const update = await recordAttempt(key, score, 100)
            setProgress(update.progress)
            setChecked(signature)
        } finally {setSaving (false)}
    } 

    return (
        <Card className="grid min-w-0 gap-3 text-sm" data-practice={exercise}>
            <p>
                {task.brief[lang]}
            </p>
            <p>
                {ar ? 'كل الإجراءات محاكاة محلية. ما رح ينبعت أو يننشر أي شي.'
                : 'Local simulation only. Nothing is sent or published.'
                 
            }
            </p>

            <div className="flex flex-wrap items-center gap-2">
                <strong>
                    {ar ? 'حمّل مثال بالمدخلات' : 'Load sample input'}
                </strong>
                {task.cases.map((sample, index) => (
                    <Button size="sm" variant="outline" key={index} 
                    disabled={busy || !nodes.some(n => n.type === 'userInput')}
                    title={sample.input[lang]} onClick={() => load(index)}>
                        {index + 1}
                    </Button>
                ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" data-check-all="" onClick={check} disabled={busy || saving || visible}>
                    {ar ? 'اختبر الحالات الثلاث' : 'Check all 3 cases'}
                </Button>
                <Button size="sm" variant="ghost" aria-expanded={hint} onClick={() => setHint(!hint)}>
                    {ar ? 'تلميح' : 'Hint'}
                </Button>
                <small>
                    {ar ? 'المحاولات' : 'Attempts'} · {progress.attempts}
                </small>
                {progress.completedAt && <strong className="text-tertiary">
                  {ar ? 'مكتمل' : 'Completed'}    
                </strong>}
            </div>

            {progress.temporary && <small>
               {ar ?  'التقدّم محفوظ مؤقتاً بهالجلسة.' : 'Progress is saved for this session only.'}    
            </small>}
            {hint && <p>{task.hint[lang]}</p>}

            {visible && <div className="grid min-w-0 gap-2">
              <strong role="status">
                {ar ? 'حالات ناجحة' : 'Cases passed'} · {passed} / {results.length}
             </strong>    

             {results.map((result, index) => (
                <details key={index} data-pass={result.passed}
                className="rounded-xl bg-surface-container-low p-3 [overflow-wrap: anywhere]">
                    <summary className="cursor-pointer font-bold">
                        {result.passed ? (ar ? 'نجحت' : 'Pass') : (ar ? 'راجع' : 'Review')} · {result.input}
                    </summary>

            <p>
                {ar ? 'المطلوب' : 'Expected'} · {result.expected}
            </p>

            {result.output && <p>
              {ar ? 'النتيجة': 'Actual'} · <bdi>{result.output}</bdi>
            </p>}
            {!result.passed && <p>{result.feedback}</p>}
                </details>
             ))}

             <Button size="sm" variant="outline" onClick={() => setChecked(undefined)}>
                {ar ? 'جرب من جديد' : 'Try again'}
             </Button>
            </div>}
        </Card>
    )
}