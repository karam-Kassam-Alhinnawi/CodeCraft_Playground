import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, CircleDashed } from 'lucide-react'
import { analyzePrompt, exercises, type Exercise } from '../engine/promptAnalysis'
import { isPractical, tasks } from '../engine/practical'
import '../styles/prompt-analysis.css'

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
        </>
      )}
    </section>
  )
}
