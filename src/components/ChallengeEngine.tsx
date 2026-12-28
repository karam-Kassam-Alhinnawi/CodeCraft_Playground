import { useEffect, useId, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Answer, Challenge, Hint , Question} from '../types/learning'
import { grade, initial, matches, normalize, readProgress, recordAttempt, revealHint } from '../engine/verification'
import { Badge, Button, Input } from './ui'
import '../styles/challenge.css'
import {useLiveQuery} from 'dexie-react-hooks'
import {db, localUserId, type SavedAnswer} from '../db/database'
import {databaseAvailable, readDraft, saveDraft} from '../db/storage'

type Quiz = Extract<Challenge['activity'], { kind: 'quiz' }>
function Ordering({ items, values, change, translate }: {
  items: readonly Answer[]
  values: string[]
  change: (values: string[]) => void
  translate: (key: string) => string
}) {
  const list = useRef<HTMLOListElement>(null)
  const [target, setTarget] = useState<number>()
  const [source, setSource] = useState<number>()
  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= values.length) return
    const next = [...values]
    next.splice(to, 0, ...next.splice(from, 1))
    change(next)
  }
  function destination(y: number) {
    const rows = Array.from(list.current!.children)
    const index = rows.findIndex(row => row.getBoundingClientRect().bottom >= y)
    return index < 0 ? rows.length - 1 : index
  }
  return (
    <ol ref={list} className="practice-stack" aria-live="polite">
      {values.map((id, index) => {
        const label = translate(items.find(item => item.id === id)!.textKey)
        return (
          <li key={id} className="practice-row" data-target={target === index}>
            <span className="practice-handle" aria-hidden="true"
              onPointerDown={event => {
                if (!event.isPrimary || event.button !== 0) return
                event.currentTarget.setPointerCapture(event.pointerId)
                setSource(index)
                setTarget(index)
              }}
              onPointerMove={event => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) setTarget(destination(event.clientY))
              }}
              onPointerUp={event => {
                if (source === index && event.currentTarget.hasPointerCapture(event.pointerId)) {
                  move(index, destination(event.clientY))
                  setSource(undefined)
                  setTarget(undefined)
                }
              }}
              onLostPointerCapture={() => { setSource(undefined); setTarget(undefined) }}>
              <GripVertical size={18} /> {index + 1}
            </span>
            <span className="practice-label">{label}</span>
            {([-1, 1] as const).map(step => (
              <Button key={step} size="sm" variant="ghost"
                aria-label={translate(step < 0 ? 'practice.up' : 'practice.down') + ' · ' + label}
                disabled={index + step < 0 || index + step >= values.length}
                onClick={() => move(index, index + step)}>
                {step < 0 ? <ArrowUp size={17} /> : <ArrowDown size={17} />}
              </Button>
            ))}
          </li>
        )
      })}
    </ol>
  )
}

function snapshot(questions: Question[], values: string[][]): SavedAnswer[] {
  return questions.map(({id, response}, index) => ({
    questionId: id,
    kind: response.kind,
    values: [...values[index]],
    fieldIds: response.kind === 'structured-text' ? response.fields.map(field => field.id) : undefined
  }))
}

function restore(questions: Question[], answers?: SavedAnswer[]){
   if(!answers || answers.length !== questions.length) return 
   const rows: string[][] = []
   for(const {id, response} of questions){
    const saved = answers.find(a => a.questionId === id && a.kind === response.kind)
    if(!saved) return
    const values = saved.values
    if(response.kind === 'structured-text'){
      if(values.length !== response.fields.length || response.fields.some((f,i) => f.id !== saved.fieldIds?.[i])) return 
    } else {
      if(response.kind === 'free-text' || new Set(values).size !== values.length) return
      const options = response.kind === 'ordering' ? response.items : response.choices 
      if(response.kind === 'ordering' && values.length !== options.length) return
      if(response.kind === 'single-choice' && values.length > 1) return
      if(values.some(value => !options.some(item => item.id === value))) return
    }
    rows.push([...values])
   } 
   return rows 
}

function AttemptHistory({id, questions, translate}: {
  id: string
  questions: Question[]
  translate: (key: string) => string
}) {
  const {t, i18n} = useTranslation()
  const history = useLiveQuery(async () => {
    if(!databaseAvailable()) return []
    return db.challengeAttempts.where('[userId+challengeId]').equals([localUserId, id])
    .reverse().filter(row => !!row.submission?.answers).limit(5).toArray()
  }, [id], [])
  if(!history.length) return null
  return (
    <details className="quiz-history">
      <summary>
        {t('practice.history')}
      </summary>
      <ol>
        {history.map(({attemptNumber, submission}) => {
          if(!submission) return null
          const rows = restore(questions, submission.answers)
          return (
            <li key={attemptNumber}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>
                  {t('practice.attemptNo', {n: attemptNumber})} · <bdi>{Math.round(submission.score)}%</bdi>
                </strong>
                <time dateTime={submission.submittedAt}>
                  {new Date(submission.submittedAt).toLocaleString(i18n.resolvedLanguage, {dateStyle: 'medium', timeStyle: 'short'})}
                </time>
              </div>

              {rows?.map((row, i) => {
                const {id, response} = questions[i]
                const options = response.kind === 'ordering' ? response.items : 'choices' in response ? response.choices : []
                return (
                  <div key={id} className="quiz-values">
                    {row.map((value, j) => {
                      const option = options.find(item => item.id === value)
                      return (
                        <span key={j}>
                          {response.kind === 'ordering' && (j+1) + '.'}
                          {response.kind === 'structured-text' && translate(response.fields[j].labelKey) + '.'}
                          <bdi>{option ? translate(option.textKey) : value}</bdi>
                        </span>
                      )
                    })}
                  </div>
                )
              })}
            </li>
          )
        })}
      </ol>
    </details>
  )
}

export function ChallengeEngine({ lessonId, quiz, instructionsKey, challengeId, hints = [] }: {
  lessonId: string
  quiz: Quiz
  instructionsKey: string
  challengeId: string
  hints?: readonly Hint[]
}) {
  const { t, i18n } = useTranslation()
  const uid = useId()
  const questions = quiz.questions.filter(q => q.response.kind !== 'free-text')
  const fresh = () => questions.map(q => initial(q.response))
 const [restored] = useState(() => {
  const draft = readDraft(challengeId)
  const values = restore(questions, draft?.answers)
  return {values, checked: Boolean(values && draft?.checked)}
 })

 const [answers, setAnswers] = useState(() => restored.values ?? fresh())
 const [checked, setChecked] = useState(restored.checked)
 const [notice, setNotice] = useState<'restored' | 'stored' | 'temporary' | undefined>(restored.values ? 'restored' : undefined)

 const [progress, setProgress] = useState(() => readProgress(challengeId))
 const [earned, setEarned] = useState(false)
 const [busy, setBusy] = useState(false)
 const pending = useRef(false)
 const revision = useRef(0)
 
 function persist(values: string[][], submitted: boolean) {
  const current = ++revision.current
  void saveDraft(lessonId, challengeId, {
    answers: snapshot(questions, values), checked: submitted, savedAt: new Date().toISOString(),
  }).then(saved => {
    if(current === revision.current) setNotice(saved?'stored':'temporary')
  })
 }

 function edit(values: string[][]){
  if(pending.current) return 
  setAnswers(values)
  setChecked(false)
  setEarned(false)
  persist(values, false)
 }


  useEffect(() => {
    const refresh = () => setProgress(readProgress(challengeId))
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [challengeId])
  
  if (!questions.length) return null
  const translate = (key: string) => i18n.getResource(i18n.resolvedLanguage ?? 'ar', 'translation', key) as string
  const results = questions.map((q, i) => grade(q.response, answers[i]))
  const score = results.filter(Boolean).length * 100 / questions.length
  const ready = answers.every(row => row.length > 0 && row.every(value => normalize(value).length > 0))

  const available = [
    ...hints,
    ...questions.flatMap((q, i) => (q.hints ?? [])
      .filter(() => !checked || !results[i])
      .map(h => ({ ...h, id: JSON.stringify([q.id, h.id]) }))),
  ].sort((a, b) => (a.afterAttempts ?? 0) - (b.afterAttempts ?? 0))
  const shown = available.filter(h => progress.usedHintIds.includes(h.id))
  const next = available.find(h => !progress.usedHintIds.includes(h.id) &&
    (h.afterAttempts ?? 0) <= progress.failures)

  async function save(hint?: Hint) {
    if (pending.current || (!hint && (!ready || checked))) return
    pending.current = true
    setBusy(true)
    try {
      const result = hint
        ? await revealHint(challengeId, hint.id)
        : await recordAttempt(challengeId, score, quiz.passPercent, snapshot(questions, answers))
      setProgress(result.progress)
      if (!hint) {
        persist(answers, true)
        setChecked(true)
        setEarned(result.firstPass)
      }
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return (
    <form className="practice practice-stack" onSubmit={event => {
      event.preventDefault()
      void save()
    }}>
      <h2>{translate(instructionsKey)}</h2>
      <div className="practice-actions">
        <Badge>{t('practice.attempts')} · {progress.attempts}</Badge>
        <Badge variant="secondary">{t('practice.best')} · {Math.floor(progress.bestScorePercent)}%</Badge>
        {progress.completedAt && <Badge variant="success">✓ {t('practice.passed')}</Badge>}
      </div>
      <small role="status" className="quiz-save">
  {progress.temporary || notice === 'temporary' ? t('practice.temporary') :
    notice === 'restored' ? t('practice.restored') : notice === 'stored' ? t('practice.stored') : null}
</small>

      {questions.map(({ id, promptKey, response, explanationKey }, i) => {
        const values = answers[i]
        function change(next: string[]) {
            edit(answers.map((row, j) => i === j ? next : row))
        }
        return (
          <fieldset disabled={busy} key={id} className="practice-stack">
            <legend>{translate(promptKey)}</legend>
            {'choices' in response && response.choices.map(choice => {
              const single = response.kind === 'single-choice'
              const selected = values.includes(choice.id)
              return (
                <label key={choice.id} className="practice-row">
                  <input type={single ? 'radio' : 'checkbox'} name={uid + '-' + i}
                    checked={selected} onChange={() => change(single ? [choice.id] :
                      selected ? values.filter(value => value !== choice.id) : [...values, choice.id])} />
                  {translate(choice.textKey)}
                </label>
              )
            })}
            {response.kind === 'ordering' &&
              <Ordering items={response.items} values={values} change={change} translate={translate} />}
            {response.kind === 'structured-text' && response.fields.map((field, j) => (
              <Input key={field.id} label={translate(field.labelKey)} value={values[j]} dir="auto"
                error={checked && !matches(field, values[j]) ? t('practice.fix') : undefined}
                onChange={event => change(values.map((value, k) => k === j ? event.target.value : value))} />
            ))}
            <div role="status" className={checked ? (results[i] ? 'success' : 'practice-error') : undefined}>
              {checked && (results[i] ? '✓ ' + t('practice.correct') + (explanationKey ? ' ' + translate(explanationKey) : '') :
                ['✕', t('practice.retry')].join(' '))}
            </div>
          </fieldset>
        )
      })}
      <div role="status">{checked && earned && t('practice.earned')}</div>
      {!(checked && score === 100) && shown.map((h, index) => (
        <aside key={h.id}>
          <strong>{t('practice.hint')} {index + 1} · </strong>{translate(h.textKey)}
        </aside>
      ))}
      <div className="practice-actions">
        <Button type="submit" disabled={!ready || checked || busy}>{t('practice.check')}</Button>
        {next && !(checked && score === 100) && (
          <Button variant="outline" disabled={busy} onClick={() => void save(next)}>
            {t('practice.showHint')}
          </Button>
        )}
        <Button variant="ghost" disabled={busy} onClick={() => { edit(fresh()); setChecked(false) }}>
          {t('practice.reset')}
        </Button>
        <span role="status">{checked && questions.length > 1 &&
          [t('practice.score'), Math.floor(score) + '%', score >= quiz.passPercent && t('practice.passed')].filter(Boolean).join(' · ')}</span>
      </div>
      {progress.attempts > 0 && <AttemptHistory id={challengeId} questions={questions} translate={translate} />}
    </form>
  )
}
