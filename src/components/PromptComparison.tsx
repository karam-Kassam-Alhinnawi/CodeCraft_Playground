import { isPractical, tasks, type Practical } from '../engine/practical'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RotateCcw, Undo2 } from 'lucide-react'
import { analyzePrompt, exercises, type Exercise } from '../engine/promptAnalysis'
import type { Draft } from './PromptBuilder'
import { Badge, Button, Card, Textarea } from './ui'
import '../styles/prompt-comparison.css'

const situations = ['gate', 'bags', 'flight', 'seat', 'checkin'] as const
const phrases = {
  simple: [
    'Where is gate five?', 'Where are my bags?', 'Is my flight late?',
    'Can I sit here?', 'Where can I check in?',
  ],
  simpleLong: [
    'Can you tell me where gate five is, please?', 'Where can I find my bags after the flight?',
    'Can you tell me if my flight is late?', 'Can I have a seat next to the window?',
    'Where do I go to check in for my flight?',
  ],
  concise: [
    'Could you direct me to gate five?', 'Where is the baggage claim area?',
    'Has my departure been delayed?', 'Could I request an aisle seat?', 'Which check-in counter should I use?',
  ],
  standard: [
    'Could you please direct me to the departure gate for my flight?',
    'Where can I collect my checked luggage after landing?',
    'Could you confirm whether my flight is departing on schedule?',
    'Would it be possible to switch to an aisle seat?',
    'Which counter should I use to check in for this flight?',
  ],
}

function PracticeResult({ exercise, found }: { exercise: Practical; found: Set<string> }) {
  const { i18n } = useTranslation()
  const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'
  const task = tasks[exercise]
  const full = Object.keys(task.rules).every(key => found.has(key))
  if (exercise === 'json' && found.has('format')) {
    const data = {
      title: found.has('record') ? 'AI Basics' : null,
      lessons: found.has('value') ? (found.has('lessons') ? 5 : '5') : null,
      free: found.has('access') ? (found.has('free') ? true : 'yes') : null,
    }
    return <pre dir="ltr" className="practice-json">{JSON.stringify(data, null, 2)}</pre>
  }
  if (exercise === 'marketing' && full) {
    const [head, ...rows] = task.result[lang].split('\n')
    const footer = rows.pop()
    return <><table>
      <thead><tr>{head.split('|').map(cell => <th key={cell}>{cell}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row}>{row.split('|').map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody>
    </table><strong>{footer}</strong></>
  }
  return <p style={{ whiteSpace: 'pre-line' }}>{(full ? task.result : task.basic)[lang]}</p>
}

function Simulation({ prompt, exercise }: { prompt: string; exercise: Exercise }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'
  const matches = analyzePrompt(exercise, prompt).filter(check => check.evidence)
  const found = new Set(matches.map(check => check.id))
  if (!prompt.trim()) return <p>{t('compare.empty')}</p>
  if (!matches.length) return <p>{t('compare.unmatched')}</p>

  function renderOutput() {
    if (isPractical(exercise)) return <PracticeResult exercise={exercise} found={found} />
    if (!found.has('context')) return <p>{t(exercise === 'airport' ? 'compare.generalAirport' : 'compare.generalQuiz')}</p>
    if (exercise === 'quiz') {
      const level = found.has('audience') ? 'easy' : 'advanced'
      const questions = ([1, 2, 3] as const).slice(0, found.has('count') ? 3 : 2)
        .map(n => t(`compare.${level}${n}`))
      return found.has('format')
        ? <ol>{questions.map(q => <li key={q}>{q}</li>)}</ol>
        : <p>{questions.join(' ')}</p>
    }
    const short = found.has('limit')
    const bank = found.has('audience') ? (short ? phrases.simple : phrases.simpleLong)
      : (short ? phrases.concise : phrases.standard)
    const lines = bank.slice(0, found.has('count') ? 5 : 2)
    if (!found.has('format')) return <p lang="en" dir="ltr">{lines.join(' ')}</p>
    return (
      <table>
        <thead><tr><th>{t('compare.situation')}</th><th>{t('compare.phrase')}</th></tr></thead>
        <tbody>{lines.map((line, i) => (
          <tr key={line}><td>{t(`compare.${situations[i]}`)}</td><td dir="ltr" lang="en">{line}</td></tr>
        ))}</tbody>
      </table>
    )
  }

  return (
    <>
      {renderOutput()}
      <div className="comparison-matches">
        <small>{t('compare.matches')}</small>
        {matches.map(({ id }) => <Badge key={id} variant="primary">{isPractical(exercise)
          ? Object.entries(tasks[exercise].rules).find(([key]) => key === id)?.[1].label[lang]
          : t(`analysis.${id as 'audience' | 'context' | 'format' | 'count' | 'limit'}`)}</Badge>)}
      </div>
    </>
  )
}

type Side = 'A' | 'B'
type Pair = Partial<Record<Side, string>>

export function PromptComparison({ editor, draft, exercise, setExercise }: {
  editor: string
  draft: Draft
  exercise: Exercise
  setExercise: (id: Exercise) => void
}) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'
  const [edits, setEdits] = useState<Partial<Record<Exercise, Pair>>>({})
  const [undo, setUndo] = useState<{ id: Exercise; pair: Pair }>()
  const builder = (['role', 'task', 'context', 'constraints', 'examples', 'format'] as const)
    .filter(part => draft[part]?.trim())
    .map(part => t(`builder.${part}`) + ':\n' + draft[part]?.trim()).join('\n\n')
  const pair = edits[exercise] ?? {}
  const value = (side: Side) => pair[side] ?? (isPractical(exercise) ? tasks[exercise][side][lang] : t(`compare.${exercise}${side}`))

  function update(next: Pair, remember = true) {
    setUndo(remember ? { id: exercise, pair } : undefined)
    setEdits(current => ({ ...current, [exercise]: next }))
  }

  return (
    <section className="comparison" aria-label={t('compare.title')}>
      <div className="comparison-bar">
        <label>{t('analysis.label')}
          <select value={exercise} onChange={event => {
            const next = exercises.find(item => item === event.target.value)
            if (next) { setExercise(next); setUndo(undefined) }
          }}>
            {exercises.map(item => <option key={item} value={item}>{isPractical(item) ? tasks[item].title[lang] : t(`analysis.${item}`)}</option>)}
          </select>
        </label>
        <Button size="sm" variant="outline" onClick={() => update({ ...pair, B: value('A') })}>
          {t('compare.fromA')}
        </Button>
        <Button size="sm" variant="ghost" disabled={!Object.keys(pair).length} onClick={() => update({})}>
          <RotateCcw size={15} />{t('compare.reset')}
        </Button>
        {undo?.id === exercise && <Button size="sm" variant="ghost" onClick={() => update(undo.pair, false)}>
          <Undo2 size={15} />{t('editor.undo')}
        </Button>}
      </div>
      {isPractical(exercise) && <strong>{tasks[exercise].brief[lang]}</strong>}
      <p>{t('compare.guide')}</p>
      <div className="comparison-grid">
        {(['A', 'B'] as const).map(side => (
          <Card key={side} className="comparison-side">
            <Textarea rows={5} dir="auto" label={t(`compare.${side}`)}
              value={value(side)} onChange={event => update({ ...pair, [side]: event.target.value }, false)} />
            <div className="comparison-import">
              <Button variant="outline" size="sm" disabled={!editor.trim()}
                onClick={() => update({ ...pair, [side]: editor })}>{t('compare.fromEditor')}</Button>
              <Button variant="outline" size="sm" disabled={!builder}
                onClick={() => update({ ...pair, [side]: builder })}>{t('compare.fromBuilder')}</Button>
            </div>
            <section className="comparison-output">
              <h2>{t(`compare.out${side}`)}</h2>
              <Simulation exercise={exercise} prompt={value(side)} />
            </section>
          </Card>
        ))}
      </div>
    </section>
  )
}
