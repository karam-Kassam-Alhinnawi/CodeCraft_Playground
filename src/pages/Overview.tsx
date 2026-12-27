import { ArrowRight, CheckCircle2, GraduationCap, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { CourseBanner } from '../components/PageElements'
import { Button, Card, ProgressBar } from '../components/ui'
import { courses, lessons, progress } from '../data/catalog'
import { usePlayground } from '../layout/preferences'
import { LabGrid } from './Labs'
import {XPBreakdown} from '../components/Experience'
import {AchievementGrid} from '../components/Achievements'

export function Dashboard(){
  const { t } = useTranslation()
 
   return (
    
    <>
      <h1>{t('shell.welcome')}</h1>
      <CourseBanner />
      <section>
        <div className="section-header">
          <h2>{t('shell.explore')}</h2>
  <Link className="text-link" to="/labs">
            {t('shell.allLabs')} <ArrowRight size={17} className="directional" aria-hidden="true" />
          </Link>
        </div>
        <LabGrid featured />

        
      </section>
    </>
  )
}

export function  Achievements() {
  const { t } = useTranslation()
  const { completed } = usePlayground()
  const left = Math.min(...courses.map(course => progress(course, completed).remaining))
  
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


