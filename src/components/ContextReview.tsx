import { contextFeedback } from '../data/contextFeedback'
import { scenarioFor } from '../data/contextScenarios'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, CircleAlert } from 'lucide-react'
import { evaluateContext, exercises, type ContextId, type ExerciseId } from '../engine/contextEvaluation'
import { readProgress, recordAttempt } from '../engine/verification'
import { Button } from './ui'

interface Props {
  exercise: ExerciseId
  selected: ContextId[]
  flagged: ContextId[]
  used?: number
  capacity: number
  encoding: string
}

export function ContextReview({ exercise, selected, flagged, used, capacity, encoding }: Props) {
  const { t, i18n } = useTranslation()
  const key = 'context-' + exercise
  const [progress, setProgress] = useState(() => readProgress(key))
  const [saving, setSaving] = useState(false)
  const [checked, setChecked] = useState<string>()
  const [history, setHistory] = useState<ContextId[][]>([])
  const rules = exercises[exercise]
  const review = evaluateContext(rules, selected, flagged, used, capacity)
  const signature = JSON.stringify([selected, flagged, used, capacity, encoding, i18n.resolvedLanguage])
  const visible = review.ready && checked === signature
  const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'
  const scenario = scenarioFor(exercise)
  const titleOf = (id: ContextId) => scenario?.cards[id].title[lang] ?? t(`cards.${id}`)
  const names = (items: ContextId[]) => items.map(titleOf).join(' · ')
  const ar = lang === 'ar'
  const guide = contextFeedback[exercise]
  const suggested = [...new Set<ContextId>([rules.first, ...rules.required, ...rules.taskCards])]
  const missing = [...review.missing, ...review.taskMissing]
  const comparisons = [
    { label: ar ? 'اختيارك' : 'Your selection', cards: selected },
    { label: ar ? 'ترتيب مقترح' : 'Suggested selection', cards: suggested },
    ...(history.length > 1 ? [{ label: ar ? 'المحاولة السابقة' : 'Previous attempt', cards: history[0] }] : []),
  ]
  const output = guide.output[lang]
  const feedback = {
    required: t('review.add', { names: names(review.missing) }),
    relevant: t('review.remove', { names: names(review.irrelevant) }),
    budget: t('review.trim', { n: Math.max(0, (used ?? 0) - capacity) }),
    conflict: [
      review.unmarked.length && (scenario?.hint[lang] ?? t('review.find')),
      review.mistaken.length && t('review.unflag', { names: names(review.mistaken) }),
      review.retained.length && t('review.remove', { names: names(review.retained) }),
    ].filter(Boolean).join(' '),
    task: [
      review.taskMissing.length && t('review.add', { names: names(review.taskMissing) }),
      review.wrongOrder && t('review.first', { name: titleOf(rules.first) }),
    ].filter(Boolean).join(' '),
  }

  async function check() {
    if (!review.ready || saving || visible) return
    setSaving(true)
    try {
      const result = await recordAttempt(key, review.passed ? 100 : 0, 100)
      setProgress(result.progress)
      setHistory(last => [...last.slice(-1), [...selected]])
      setChecked(signature)
    } finally { setSaving(false) }
  }

  return (
    <section className="context-review">
      <div className="review-actions">
        <Button onClick={check} disabled={!review.ready || visible || saving}>{t('review.check')}</Button>
        <small>{t('practice.attempts')} · {progress.attempts}</small>
        {progress.completedAt && <small className="success">{t('review.earned')}</small>}
      </div>
      {progress.temporary && <small>{t('practice.temporary')}</small>}
      <div role="status" aria-atomic="true">
        {visible && <>
          <h3>{t(review.passed ? 'review.success' : 'review.revise')}</h3>
          <ul>
            {(['required', 'relevant', 'budget', 'conflict', 'task'] as const).map(id => {
              const ok = review.checks[id]
              const Icon = ok ? CheckCircle2 : CircleAlert
              return (
                <li key={id} data-check={id} data-ok={ok}>
                  <Icon size={18} aria-hidden="true" />
                  <div>
                    <strong>{t(`review.${id}`)}</strong>
                    <span>{ok ? t('review.met') : feedback[id]}</span>
                  </div>
                </li>
              )
            })}
          </ul>
        </>}
      </div>
      {visible && <div className="grid gap-4 py-4" data-results="">
        <div className="grid gap-3 md:grid-cols-3">
          {comparisons.map(({ label, cards }) => (
            <div key={label} className="rounded-xl bg-surface-container-low p-4">
              <strong>{label}</strong>
              {!cards.length && <p>{ar ? 'ما اخترت أي بطاقة' : 'No cards selected'}</p>}
              {cards.map((id, index) => (
                <p key={id} className="mt-2 text-sm">
                  {index + 1}. {titleOf(id)}
                </p>
              ))}
            </div>
          ))}
        </div>
        {missing.length > 0 && <div>
          <h4 className="font-bold">{ar ? 'ليش هالبطاقات مهمّة؟' : 'Why these cards matter'}</h4>
          {missing.map(id => <p key={id} className="mt-2 text-sm">
            <strong>{titleOf(id)}</strong> — {guide.why[id]?.[lang]}
          </p>)}
        </div>}
        {review.passed && <p className="text-sm">{ar
          ? 'جرّب تغيّر ترتيب البطاقات بعد الأولى. أي ترتيب بيخلّي المهمة أوضح؟'
          : 'Try changing the order after the first card. Which version makes the task easier to follow?'}</p>}
        <details className="rounded-xl bg-surface-container-low p-4">
          <summary className="cursor-pointer font-bold">{ar ? 'مثال مكتوب مسبقاً للمهمة' : 'Prewritten example output'}</summary>
          <p className="mt-3 whitespace-pre-line text-start leading-7" dir="auto"
             lang={guide.output.en === guide.output.ar ? 'ar' : lang}>{output}</p>
        </details>
        <div>
          <Button onClick={event => {
            const panel = event.currentTarget.closest('.context-review')
            setChecked(undefined)
            requestAnimationFrame(() => {
              panel?.parentElement?.querySelector<HTMLButtonElement>('.context-lanes .context-toggle')?.focus({ preventScroll: true })
              panel?.scrollIntoView({ block: 'center' })
            })
          }}>{ar ? 'عدّل اختيارك وجرّب من جديد' : 'Revise and retry'}</Button>
        </div>
      </div>}
    </section>
  )
}
