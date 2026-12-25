import {useEffect, useState} from 'react'
import {useTranslation} from 'react-i18next'
import {CheckCircle2} from 'lucide-react'
import {normalize, readProgress, recordAttempt} from '../engine/verification'
import type {Request} from '../engine/tokenizer.worker'
import {Button, Input, ProgressBar, Textarea} from './ui'
import '../styles/token-exercises.css'

const tasks = ['compare', 'shorten', 'fit', 'bill', 'trim'] as const
type Task = typeof tasks[number]
const keyFor = (task: Task) => 'tokens-' + task
const sizes = [400, 2600, 900, 450]
const sections = ['instructions', 'source', 'archive', 'notes'] as const 
const facts = ['date', 'speaker', 'place', 'logo', 'agenda'] as const 
const initial = [true, true, true, true, true]

function useCounts(worker: Worker | undefined, texts: string[])
{
    const request = JSON.stringify(texts)
    const [reply, setReply] = useState<{worker: Worker; request: string; counts: number[] | null}>()
    useEffect(() => {
        if(!worker || request === '[]') return
        const {port1, port2} = new MessageChannel()
        port1.onmessage = event => setReply({
            worker, request, counts: event.data
        })
        const timer = setTimeout(() => {
            worker: postMessage({texts: JSON.parse(request), port: port2} satisfies Request, [port2])
        }, 120)
        return () => {clearTimeout(timer); port1.close(); port2.close()}
    }, [worker, request])
    return reply && reply.worker === worker && reply.request 
    === request ? reply.counts : undefined
}

export function TokenExercises({worker, active}: {worker?: Worker; active: boolean}){
    const {t, i18n} = useTranslation()
    const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'
    const [task, setTask] = useState<Task>('compare')
    const [progress, setProgress] = useState(() => tasks.map(id => readProgress(keyFor(id))))
    const [arabic, setArabic] = useState('كيف أتعلم الذكاء الاصطناعي؟')
    const [english, setEnglish] = useState('How can I learn artificial intelligence?')
    const [choice, setChoice] = useState('')
    const [drafts, setDrafts] = useState<Partial<Record<'ar' | 'en', string>>>({})

    const [selected, setSelected] = useState(sizes.map(() => true))
    const [kept, setKept] = useState(initial)
    const [amount, setAmount] = useState("")
    const [checked, setChecked] = useState<string>()
    const [saving, setSaving] = useState(false)
    const index = tasks.indexOf(task)
    const saved = progress[index]
    const original = t('drills.original')
    const draft = drafts[lang] ?? original
    const lines = facts.map(key => t(`drills.${key}`))
    const texts = task === 'compare' ? [arabic, english]: task === 'shorten' ? [original, draft] :
    task === 'trim' ? [lines.join('\n'), lines.filter((_, i) => kept[i]).join('\n')] : []
    const counts = useCounts(active?worker : undefined, texts)
    const ready = !texts.length || !!counts
    const [a,b] = counts ?? [0,0]
    const budget = 4096
    const used = sizes.reduce((sum, size, i) => sum+(selected[i] ? size: 0), 512)
    const clean = normalize(draft).replace(/[أإآ]/g, 'ا')
    const limit = Math.floor(a*0.6)
    const includesTask = /\b(summarize|summarise|summary)\b|لخص|تلخيص/.test(clean) &&
    /\barticle\b|مقال/.test(clean) && 
    /\b(3|three) (bullet)?points?\b|\b(3|three) bullets?\b|(?:3|ثلاثة?) نقاط/.test(clean)
    const numeric = normalize(amount).replace(/[٫,]/g, '.')
    const monthly = ((1000 * 2 + 500 * 6) / 1000000) * 100 * 30
    const answer = a === b ? 'equal' : a > b ? 'arabic' : 'english'
    const correct = {
        compare: choice === answer,
        shorten: b <= limit && includesTask,
        fit: selected[0] && selected[1] && used <= budget, 
        bill: /^(?:\d+\.?\d*|\.\d+)$/.test(numeric) && 
        Number(numeric) === monthly,
        trim: kept.every((v,i) => v===(i===0 || i === 2 || i === 4)), 
    } [task]
    const canCheck=ready && (task === 'compare' ? !!choice && !!arabic.trim() && !!english.trim():
    task === 'shorten' ? !!draft.trim() : task === 'bill' ? !!amount.trim() : true)
    const signature = JSON.stringify([task, lang, texts, counts, choice, selected, kept, amount])
    const shown = signature === checked 
    const completed = progress.filter(item => item.completedAt).length

    async function check() {
        if(!canCheck || shown || saving) return 
        setSaving(true)
        try{
            const result = await recordAttempt(keyFor(task), correct ? 100 : 0, 100)
            setProgress(previous => previous.map((item, i) => i === index ? result.progress : item))
            setChecked(signature)
        } finally {
            setSaving(false)
        }

    function reset(){
        setChecked(undefined)
        if(task === 'compare') {
            setChoice('')
            setArabic('كيف أتعلم الذكاء الاصطناعي؟')
            setEnglish('How can I learn artificial intelligence?')
        }
        if(task === 'shorten') setDrafts({...drafts, [lang]:original})
        if(task === 'fit') setSelected(sizes.map(() => true))
        if(task === 'bill') setAmount("")
        if(task === 'trim') setKept(initial)
    }

    return (
        <section className="drills">
            <ProgressBar value={completed} max={tasks.length}
            label={t('drills.progress', {n: completed})} showValue/>
            <div className="drill-nav">
                {tasks.map((id, i) => (
                    <button key={id} type="button" aria-pressed={task === id} onClick={() => setTask(id)}>
                        {progress[i].completedAt ? <CheckCircle2 size={17} aria-label={t('done')}/> : i+1}
                        {t(`drills.${id}`)}
                    </button>
                ))}
            </div>
            <h2>{t(`drills.${task}`)}</h2>
            <p>{t(`drills.${task}Goal`)}</p>
            {task === 'compare' && <>
              <div className="drill-pair">
                <Textarea label={t('drills.arabic')} lang="ar" rows={2} dir="rtl" value={arabic}
                onChange={e => {setArabic(e.target.value); setChoice('')}} />

                <Textarea label={t('drills.english')} lang="en" rows={2} dir="ltr" value={english}
                onChange={e=>{setEnglish(e.target.value); setChoice("")}}/>
              </div>

              <div className="drill-options">
                {(['arabic', 'english', 'equal'] as const).map(item => 
                    <label key={item}>
                        <input type="radio" name="prediction" checked={choice === item}
                        onChange={() => setChoice(item)}/>
                        {t(`drills.${item}`)}
                    </label>
                )}


              </div>

               {shown && <strong>
                 {t('drills.results', {a,b})}
                </strong>}

            </>}

            {task === 'shorten' && <>
               <Textarea label={t('drills.rewrite')} dir="auto" value={draft} rows={4} 
               onChange={e => setDrafts({...drafts, [lang]: e.target.value})} />
               {counts && <strong>
                 {t('drills.target', {a,b,limit})}
                </strong>}
            </>}
            {(task === 'fit' || task === 'trim') && <>
             <div className="drill-list">
                {(task === 'fit' ? setions.map(key=> t(`drills.${key}`)) : lines).map((line, i) => (
                    <label key={i}>
                        <input type="checkbox" checked={(task === 'fit' ? selected : kept)[i]}
                        onChange={() => (task === 'fit' ? setSelected: setKept) (items =>
                            items.map((item, j) => i === j ? !item : item
                ))}/> {line}
                {task === 'fit' && <bdi>{sizes[i]}</bdi>}
                    </label>
                ))}
             </div>

             {task === 'fit' && <ProgressBar max={budget} value={used} 
             label={t('drills.budget', {used, detla: Math.abs(used - budget)}) + "" + t(used > budget ? 'drills.excess' : 'drills.left')}/>}
             {task === 'trim' && counts && <strong>{t('drills.saving', {a,b, n: a - b})}</strong>}

            </>}

            {task === 'bill' && <Input label={t('drills.usd')} dir="ltr" inputMode="decimal"
            value={amount} onChange={e => setAmount(e.target.value)} />}

            {texts.length > 0 && !counts && <p role="status">
                {t(counts === null ? 'tokens.failed' : 'tokens.loading')}
                </p>}

            <div className="drill-options">
                <Button onClick={check} disabled={!canCheck || shown || saving}>
                    {t('practice.check')}
                </Button>

                <small>
                    {t('practice.attempts')} · {saved.attempts} 
                </small>
            </div>
            <div role="status">
                {shown && <div className="drill-feedback" data-ok={correct}>
                    <strong>
                        {t(correct ? 'practice.correct' : 'practice.retry')}
                    </strong>
                    <p>{t(correct ? `drills.${task}Success`: `drills.${task}Hint`)}</p>
                
                     {correct && index <tasks.length - 1 && <Button variant="outline" onClick={() => setTask(tasks[index+1])}>
                        {t('drills.next')}
                     </Button>}
                </div> }
            </div>
            {saved.temporary && <small>
              {t('practice.temporary')}    
            </small>}
        </section>
    )
    }


}