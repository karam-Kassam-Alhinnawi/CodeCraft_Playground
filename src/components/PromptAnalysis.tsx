import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, CircleDashed } from 'lucide-react'
import { analyzePrompt, exercises, type Exercise } from '../engine/promptAnalysis'
import { isPractical, tasks } from '../engine/practical'
import '../styles/prompt-analysis.css'
import {readProgress, recordAttempt} from '../engine/verification'
import {Button} from './ui'

function SubmitExercise({exercise, prompt, met, total} : {
  exercise: Exercise
  prompt: string
  met: number
  total: number
}) {
  const {t} = useTranslation()
  const key = 'prompt-' + exercise
  const [progress, setProgress] = useState(() => readProgress(key))
  const [submitted, setSubmitted] = useState<string>()
  const [busy, setBusy] = useState(false)
  const ready = Boolean(prompt.trim()) && total > 0 && !busy && submitted !== prompt

  async function submit(){
    if(!ready) return
    setBusy(true)
    try {
      const result = await recordAttempt(key, met === total ? 100 : 0, 100)
      setProgress(result.progress)
      setSubmitted(prompt)

    } finally {setBusy(false)}
  }

  return(
    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
      <Button size="sm" onClick={submit} disabled={!ready}>
        {t('xp.submit')}
      </Button>
      <span>
        {t('practice.attempts')} · {progress.attempts}
      </span>
      <span role="status">
        {submitted === prompt && (met === total ? t('practice.passed') : t('xp.requirements') + ' ' + met + ' / ' + total)}
        {submitted !== prompt && progress.completedAt && t('done')}
      </span>
    </div>
  )
}

export function PromptAnalysis({ prompt, exercise, setExercise }: {
  prompt: string
  exercise: Exercise | ''
  setExercise: (exercise: Exercise | '') => void
}) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'
  const task = isPractical(exercise) ? tasks[exercise] : undefined
  const checks = useMemo(() => exercise ? analyzePrompt(exercise, prompt) : [], [exercise, prompt])

  return (
    <section className="prompt-analysis" aria-label={t('analysis.label')}>
      <label>
        {t('analysis.label')}
        <select value={exercise} onChange={event => {
          const value = event.target.value
          setExercise(exercises.find(item => item === value) ?? '')
        }}>
          <option value="">{t('analysis.off')}</option>
          {exercises.map(item => <option key={item} value={item}>{isPractical(item) ? tasks[item].title[lang] : t(`analysis.${item}`)}</option>)}
        </select>
      </label>
      {exercise && (
        <>
          <p>{isPractical(exercise) ? tasks[exercise].brief[lang] : t(`analysis.${exercise}Brief`)}</p>
          {task && 'source' in task && <blockquote className="practice-source">{task.source[lang]}</blockquote>}
          <ul>
            {checks.map(({ id, evidence }) => {
              const Icon = evidence ? CheckCircle2 : CircleDashed
              const rule = task && Object.entries(task.rules).find(([key]) => key === id)?.[1]
              const oldKey = id as 'audience' | 'context' | 'format' | 'count' | 'limit'
              const hint = isPractical(exercise) ? null : oldKey === 'limit'
                ? t('analysis.airportlimit') : t(`analysis.${exercise}${oldKey}`)
              return (
                <li key={id} data-found={Boolean(evidence)}>
                  <strong><Icon size={17} aria-hidden="true" />{rule ? rule.label[lang] : t(`analysis.${oldKey}`)}</strong>
                  {hint && <span>{hint}</span>}
                  <small>{evidence ? t('analysis.found') : t('analysis.missing')}</small>
                  {evidence && <details>
                    <summary>{t('analysis.evidence')}</summary>
                    <bdi dir="auto">{evidence}</bdi>
                  </details>}
                </li>
              )
            })}
          </ul>
          <small>{t('analysis.scope')} {t('analysis.note')}</small>
          <SubmitExercise key={exercise} exercise={exercise} prompt={prompt} met={checks.filter(item => item.evidence).length} total={checks.length}/>
        </>
      )}
    </section>
  )
}
