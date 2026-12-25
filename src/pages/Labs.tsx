import { lazy, Suspense } from 'react'
import { TemperatureLab } from '../components/TemperatureLab'
import { ContextCards } from '../components/ContextCards'
import { TokenizerLab } from '../components/TokenizerLab'
import { PromptEditor } from '../components/PromptEditor'
import { ArrowUpRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { BackLink } from '../components/PageElements'
import { Card } from '../components/ui'
import { labs } from '../data/catalog'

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

export function Lab({ lab }: { lab: typeof labs[number] }) {
  const { t } = useTranslation()
  return (
    <>
      <BackLink to="/labs" label={t('shell.allLabs')} />
      <h1>{t(`lab.${lab.id}.name`)}</h1>
      {lab.id === 'prompt' && <PromptEditor />}
      {lab.id === 'tokenizer' && <TokenizerLab />}
      {lab.id === 'context' && <ContextCards />}
      {lab.id === 'temperature' && <TemperatureLab />}
      {lab.id === 'agents' && (
        <Suspense fallback={<p role="status">{t('lab.agents.body')}</p>}>
          <AgentCanvas />
        </Suspense>
      )}
    </>
  )
}
