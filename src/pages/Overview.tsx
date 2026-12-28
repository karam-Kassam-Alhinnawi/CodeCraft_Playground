import { CheckCircle2, GraduationCap, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { Button, Card, ProgressBar } from '../components/ui'
import { courses, lessons, progress } from '../data/catalog'
import { usePlayground } from '../layout/preferences'
import {XPBreakdown} from '../components/Experience'
import {AchievementGrid} from '../components/Achievements'
export {Dashboard} from './Dashboard'
import { useSyncExternalStore } from 'react'
import {readXP, subscribeXP} from '../db/storage'

export function  Achievements() {
  const { t } = useTranslation()
  const { completed } = usePlayground()
  const {count} = useSyncExternalStore(subscribeXP, readXP)
  const left = count.course ? 0 : Math.min(...courses.map(course => progress(course, completed).remaining))
  
  return (
    <>
     <h1>{t(('nav.achievements'))}</h1>
     <AchievementGrid/>
     <XPBreakdown/>
     <Card className="panel">
      <ProgressBar
       label={t('shell.completed', {total: lessons.length, done: completed.length})}
       max={lessons.length}
       value={completed.length}
       showValue
      />
      <div className="list-row">
        <GraduationCap aria-hidden="true"/>
        <strong>
          {t('shell.firstCourse')}
        </strong>
        {left === 0
         ? <CheckCircle2 className="success" aria-label={t('done')} />
         : <span>{t('shell.remaining', {number: left})}</span>
        } 
      </div>
      <Link className="text-link" to="/learn">
       {t('course.catalog')}
      </Link>
     </Card>
    </>
  )
}

export function Settings () {
  const { t } = useTranslation()
  const { theme, toggleTheme } = usePlayground()
  const dark = theme === 'dark'
  const Icon = dark ? Sun : Moon

  return (
    <>
      <h1>{t('nav.settings')}</h1>
      <Card className="panel">
        <div className="list-row">
          <strong>{t('shell.language')}</strong>
          <LanguageSwitcher />
        </div>
        <div className="list-row">
          <strong>
            
            {t('shell.appearance')}</strong>
          <Button variant="outline" onClick={toggleTheme}>
            <Icon size={18} aria-hidden="true" />
            {dark ? t('shell.lightSwitch') : t('shell.darkSwitch')}
          </Button>
        </div>
      </Card>
    </>
  )
}

export function NotFound () {
  const { t } = useTranslation()
  
  return (
    <>
      <h1>{t('shell.missing')}</h1>
      <Link to="/dashboard" className="text-link">{t('shell.return')}</Link>
    </>
  )
}


