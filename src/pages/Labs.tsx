import { lazy, Suspense } from 'react'
import { TemperatureLab } from '../components/TemperatureLab'
import { ContextCards } from '../components/ContextCards'
import { TokenizerLab } from '../components/TokenizerLab'
import { PromptEditor } from '../components/PromptEditor'
import { ArrowUpRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { BackLink } from '../components/PageElements'
import { Card } from '../components/ui'
import { labs, lessonLab, loadLesson } from '../data/catalog'
import {usePlayground} from '../layout/preferences'

import type {Exercise} from '../engine/promptAnalysis'
import type {ExerciseId} from '../engine/contextEvaluation'
import type {Activity} from '../engine/automationChallenge'

const AgentCanvas = lazy(() => import('../components/AgentCanvas'))

export function LabGrid({ featured = false }: { featured?: boolean }) {
  const { t } = useTranslation()
  const visibleLabs = featured ? labs.slice(0, 3) : labs
  return (
    <div className="lab-grid">
      {visibleLabs.map(({ id, icon: Icon }) => (
        <Link className={`lab-link tone-${id}`} to={'/labs/' + id} key={id}>
          <Card className="lab-card">
            <div className="lab-icons" aria-hidden="true">
              <span className="lab-symbol"><Icon /></span>
              <ArrowUpRight className="directional" size={19} />
            </div>
            <h3>{t(`lab.${id}.name`)}</h3>
            <p>{t(`lab.${id}.summary`)}</p>
          </Card>
        </Link>
      ))}
    </div>
  )
}

export function Labs() {
  const { t } = useTranslation()
  return (
    <>
      <h1>{t('shell.explore')}</h1>
      <LabGrid />
    </>
  )
}

const promptTasks: Partial<Record<string, Exercise>> = {
  'define-the-task': 'quiz', 'providing-examples': 'caption', 'adding-constraints': 'airport',
  'chooise-the-format': 'json', 'add-context': 'quiz', 'check-ai-answers': 'summary'
}

const contextTasks: Partial<Record<string, ExerciseId>> = {
  'give-ai-context': 'website', 'context-optimization': 'agency',
  'conflicting-instructions': 'support', 'context-limitations': 'research',
  'build-study-cards': 'social',
}

const workflows: Partial<Record<string, Activity>> = {
  'ai-agents': 'study',
  automation: 'email',
  'responsible-ai': 'content'
}

export function Lab({ lab }: { lab: typeof labs[number] }) {
  const { t, i18n } = useTranslation()
  const [params] = useSearchParams()
  const {completed} = usePlayground()
  const loaded = loadLesson(params.get('lesson') ?? undefined, completed)
  const assignment = loaded && !loaded.locked ? lessonLab(loaded.lesson) : undefined 
  const origin = assignment?.id === lab.id ? loaded?.lesson : undefined
  const id = origin?.id?? ""
  const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'
  const back = origin ?'/lesson/' + id: params.has('saved') ? '/dashboard' : '/labs'
  const label = origin ? t('pathway.back') + '·' + origin.content[lang].title :
  t(params.has('saved') ? 'pathway.return' : 'shell.allLabs')

  return (
    <div key={id || lab.id}>
      <BackLink to={back} label={label} />
      <h1>{t(`lab.${lab.id}.name`)}</h1>
      {origin && assignment && <aside className="mb-5 grid gap-1 rounded-xl bg-[var(--selected)] p-4 text-sm">
        
       <strong className="text-primary">
        {t('pathway.lab')}
       </strong>
       <p>
        {i18n.getResource(lang, 'translation', assignment.task)}
       </p>
       {assignment.criteria.map(key => <p key={key}>{i18n.getResource(lang, 'translation', key)}</p>)}
      
      </aside>}
      {lab.id === 'prompt' && <PromptEditor preset={promptTasks[id]} />}
      {lab.id === 'tokenizer' && <TokenizerLab/>}
      {lab.id === 'context' && <ContextCards preset={contextTasks[id]}/>}
      {lab.id === 'temperature' && <TemperatureLab/>}
      {lab.id === 'agents' && (
        <Suspense fallback={<p role="status">{t('desk.busy')}</p>}>
          <AgentCanvas preset={workflows[id]}/>
        </Suspense>
      )}
      {origin && <div className="mt-6"><BackLink to={back} label={label} />
    </div>}
    </div>
  )
}
