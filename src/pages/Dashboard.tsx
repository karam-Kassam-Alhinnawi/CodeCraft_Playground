import {useState, useSyncExternalStore} from 'react'
import {useLiveQuery} from 'dexie-react-hooks'
import {useTranslation} from 'react-i18next'
import {Link} from 'react-router-dom'
import {
    ArrowRight, BookOpen, BookOpenCheck, CalendarDays, Check, ChevronRight, Clock3, Flame,
    Layers, MessageSquareText, Pencil, Sparkles, Trophy, Workflow, Zap
} from 'lucide-react'

import {PathArt} from '../components/PageElements'
import {Button, Card, Input, Modal, ProgressBar} from '../components/ui'
import {courses, progress} from '../data/catalog'
import {readAchievements, subscribeAchievements} from '../db/achievementStore'
import {db, localUserId} from '../db/database'
import { useCourseCopy, usePlayground } from '@/layout/preferences'
import { readXP, subscribeXP } from '@/db/storage'
import { LabGrid } from './Labs'
import {dashboardData} from '../db/experiments'
import { continueLearning } from '@/db/storage'
import {levelProgress, recentBadges, studyWeek, xpPerLevel} from '../engine/dashboard'
import '../styles/dashboard.css'


const badgeIcons = {
    'first-lesson': BookOpenCheck, 'first-prompt':
    MessageSquareText, 'five-challenges': Trophy, 
    'first-workflow': Workflow, 'first-module': Layers,
    'seven-day-streak': Flame
}

function Greeting({name}: {name?: string}){
    const {t} = useTranslation()
    const [draft, setDraft] = useState<string>()
    const [error, setError] = useState(false)
    const [busy, setBusy] = useState(false)
    async function saveName() {
        if(busy || draft === undefined) return
        setBusy(true)
        try{
            const updated = await db.userProfile.update(localUserId, {displayName: draft.trim()})
            if(updated) setDraft(undefined)
            else setError(true)
        } catch {setError(true)}
        finally {setBusy(false)}
    }

    return (
        <div className="desk-greeting">
            <h1>
                {name ? t('desk.hello', {name}) : t('shell.welcome')}
            </h1>
            {name !== undefined && <Button variant="ghost" size="sm" aria-label={t('desk.profile')}
            title={t('desk.profile')} onClick={() => {setError(false); setDraft(name)}}>
             <Pencil size={17} />
            </Button>      }

            {draft !== undefined && <Modal open onClose={() => setDraft(undefined)} title={t('desk.profile')} closeLabel={t('close')}>
                <form className="grid gap-4" onSubmit={event => {event.preventDefault(); void saveName()}}>
                    <Input autoFocus maxLength={40} dir="auto" label={t('desk.name')} value={draft}
                    description={t('desk.storage')} onChange={event => setDraft(event.target.value)} />
                    {error && <p role="alert">
                      {t('desk.profileError')}    
                    </p>}
                    <Button type="submit" loading={busy}>
                        {t('desk.saveName')}
                    </Button>
                </form>
            </Modal>}
        </div>
    )
}

function ContinueCard() {
    const {t,i18n} = useTranslation()
    const copy = useCourseCopy()
    const {completed} = usePlayground()
    const active = continueLearning(completed)
    const next = active?.next 
    const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'

    return (
         <section className="desk-hero">
            <div>
                <strong>
                    <BookOpen size={17} />
                    {active ? copy(active.course).title : t('road.all')}
                </strong>
                <h2>
                    {next ? next.content[lang].title : t('desk.finished')}
                </h2>
                {next && <p>
                   {t('desk.lesson', {index: active.course.lessons.indexOf(next) + 1, total: active.course.lessons.length})}
                   <span aria-hidden="true">·</span>    <Clock3 size={15}/>
                   {t('road.mins', {n: next.durationMinutes})}
                </p>}
                <Link className="banner-button" to={next ? '/lesson/' + next.id : '/learn'}>
                 {next ? t(active.started ? 'course.resume' : 'course.start') : t('road.review')}
                 <ArrowRight className="directional" size={18} />
                </Link>
            </div>
            <PathArt/>
         </section>
    )
}

function LevelCard() {
    const {t, i18n} = useTranslation()
    const {total} = useSyncExternalStore(subscribeXP, readXP)
    const {level, earned, remaining} = levelProgress(total)
    return <Card className="desk-box desk-level">
        <div className="desk-row">
            <div>
                <h2>{t('desk.level', {level})}</h2>
                <Link to="/achievements" aria-label={t('desk.xp') + '·' + total + 'XP'} title={t('xp.open')} className="desk-points">
                 <Zap aria-hidden="true" size={25} fill="currentColor" />
                 <bdi dir="ltr">
                    {total.toLocaleString(i18n.resolvedLanguage)} XP
                 </bdi>

                </Link>
            </div>

            <svg className="desk-medal" viewBox="0 0 96 106" aria-hidden="true">
                <path d="M48 4 91 28V78L48 102 5 78V28Z" fill="#1443bc" stroke="#b8d5ff" strokeWidth="6"/>
        <path d="m48 11 36 21v41L48 94 12 73V32Z" fill="#2963e2" stroke="#72b4ff" strokeWidth="2"/>
        <path d="m12 73 72-41L48 11 12 32Z" fill="#ffffff1f"/>
        <path d="m48 24 8 18 20 2-15 14 4 20-17-10-17 10 4-20-15-14 20-2Z" fill="#fff"/>
        <path d="m48 53 17 25-17-10-17 10Z" fill="#bcdfff"/>
      </svg>
            
        </div>
        <ProgressBar value={earned} max={xpPerLevel} label={t('desk.next', {remaining, level: level + 1})}/>
    </Card>

}

function CourseProgress() {
    const {t} = useTranslation()
    const {completed} = usePlayground()
    const copy = useCourseCopy()
    return <Card className='desk-box desk-courses'>
        <div className="desk-row">
            <h2>{t('desk.courses')}</h2>
            <Link className="text-link" to="/learn">
            {t('desk.all')} <ArrowRight className="directional" size={16}/>
            </Link>
        </div>
        {courses.map((course) => {
            const {count} = progress(course, completed)
            const Icon = course.icon
            return <Link key={course.id} className="desk-course" to={'/learn/' + course.id}>
                <span className="desk-icon">
                    <Icon size={21} />
                </span>
                <div>
                    <div className="desk-row">
                        <strong>
                            {copy(course).title}
                        </strong>
                        <bdi dir="ltr">
                            {Math.round(100 * count / course.lessons.length)}%
                        </bdi>
                    </div>
                    <ProgressBar max={course.lessons.length} value={count} aria-label={copy(course).title} />
                    <small>
                        {t('shell.completed', {done: count, total: course.lessons.length})}
                    </small>
                </div>
            </Link>
        })}
    </Card>
}

function ActivityCard() {
    const {t, i18n} = useTranslation()
    const {count} = useSyncExternalStore(subscribeXP, readXP)
    const {days, current, today} = useSyncExternalStore(subscribeAchievements, readAchievements)
    const week = studyWeek(today, days)
    const lang = i18n.resolvedLanguage
    const weekday = new Intl.DateTimeFormat(lang, {weekday: 'short', timeZone: 'UTC'})
    const narrow = new Intl.DateTimeFormat(lang, {weekday: 'narrow', timeZone: 'UTC'})
    const full = new Intl.DateTimeFormat(lang, {dateStyle: 'long', timeZone: 'UTC'})
    return <Card className="desk-box desk-activity justify-center gap-[1.5rem]">
        <h2>{t('desk.activity')}</h2>
        <dl className="grid grid-cols-2 gap-3 text-sm">
            {(['lesson', 'challenge'] as const).map(type => <div key={type}>
                <dt>{t(`xp.${type}`)}</dt>
                <dd className="text-xl font-bold text-primary">{count[type]}</dd>
            </div>)}
        </dl>
        <div className="desk-fire" title={t('badges.current')}>
            <Flame className="tone-temperature" size={21} />
            {t('badges.current')} · {t('badges.days', {count: current})}
        </div>
        <ol className="desk-week">
            {week.map(({day, active, date}) => {
                const description = full.format(date) + '·' + t(active ? 'desk.studied' : 'desk.emptyDay')
                return <li key={day} data-active={active} title={description} aria-current={day === today ? 'date' : undefined}>
                    <span className="sr-only">{description}</span>
                    <span aria-hidden="true" className="desk-wide">
                        {day === today ? t('desk.today') : weekday.format(date)}
                    </span>

                    <span aria-hidden="true" className="desk-short">
                        {day === today ? t('desk.today') : narrow.format(date)}
                    </span>

                    <b aria-hidden="true">
                        {active ? <Check size={17}/> : date.getUTCDate().toLocaleString(lang)}
                    </b>
                </li>
            })}
        </ol>
        <small>
            {t('desk.active', {count: week.filter(day => day.active).length})}
        </small>
    </Card>
}

function RecentAchievements() {
    const {t, i18n} = useTranslation()
    const {unlocked} = useSyncExternalStore(subscribeAchievements, readAchievements)
    const latest = recentBadges(unlocked)
    return <Card className="desk-box">
        <div className="desk-row">
            <h2>{t('desk.recent')}</h2>
            <Link to="/achievements" className="text-link">
             {t('desk.all')} <ArrowRight size={16} className="directional" />
            </Link>
        </div>
        {latest.length === 0 && <div className="desk-empty">
          <Trophy size={27} />
          <p>{t('desk.first')}</p>    
          <Link className="text-link" to="/learn">
           {t('course.start')}
           <ArrowRight className="directional" size={16} />
          </Link>
        </div>}
        {latest.map(({id, date}) => {
            const Icon = badgeIcons[id]
            return <div className="desk-entry" key={id}>
                <span className="desk-icon">
                    <Icon size={19}/>
                </span>
                <strong>
                    {t(`badges.${id}.title`)}
                </strong>
                <time dateTime={date}>
                    {new Date(date).toLocaleDateString(i18n.resolvedLanguage, {month: 'short', day: 'numeric'})}
                </time>
            </div>
        })}
    </Card>
}

function Experiments({data} : {data:
   Awaited<ReturnType<typeof dashboardData>> | undefined}) {
    const {t, i18n} = useTranslation()
    const [expanded, setExpanded] = useState(false)
    const items = data?.items ?? []
    return <Card className="desk-box desk-files">
        <div className="desk-row">
            <h2>{t('desk.experiments')}</h2>
            {items.length > 3 && <Button variant="ghost" size="sm" aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}>
              {expanded ? t('desk.less') : t('desk.more', {count: items.length})}    
            </Button>}
        </div>
        {!data && <p role="status">{t(data === null ? 'desk.offline' : 'desk.busy')}</p>}
        {data && !items.length && <div className="desk-empty">
         <p>{t('desk.empty')}</p>    
         <div className="flex flex-wrap gap-4">
            <Link className="text-link" to="/labs/prompt">
             <MessageSquareText size={17}/> {t('lab.prompt.name')}
            </Link>

            <Link className="text-link" to="/labs/agents">
             <Workflow size={17} />
             {t('lab.agents.name')}
            </Link>
         </div>
        </div>}

        {(expanded ? items : items.slice(0,3)).map(({kind, id, updatedAt, title}) => {
            const Icon = kind === 'prompt' ? MessageSquareText : Workflow
            return <Link key={kind + id} to={`/labs/${kind}?saved=${id}`} className={`desk-entry tone-${kind}`}>
                <span className="desk-icon">
                    <Icon size={19} />
                </span>
                <div>
                    <strong><bdi>{title}</bdi></strong>
                    <small>{t(`desk.${kind}`)} · {new Date(updatedAt).toLocaleDateString(i18n.resolvedLanguage, {dateStyle: 'medium'})} </small>
                </div>
                <ChevronRight className="directional" size={18}/>
            </Link>
        })}
    </Card>
}

export function Dashboard(){
    const {t, i18n} = useTranslation()
    const data = useLiveQuery(dashboardData, [])
    const {today} = useSyncExternalStore(subscribeAchievements, readAchievements)
    const date = new Date(today * 86_400_000)
    return <div className="desk">
        <header className="desk-row">
            <Greeting name={data?.name}/>
            <time dateTime={date.toISOString().slice(0,10)}>
              <CalendarDays size={17} />
              {date.toLocaleDateString(i18n.resolvedLanguage, {dateStyle: 'full', timeZone: 'UTC'})}
            </time>
        </header>
        <div className="desk-grid">
            <ContinueCard/>
            <LevelCard />
            <CourseProgress/>
            <ActivityCard />
            <Experiments data={data} />
            <RecentAchievements/>
        </div>
        <section>
            <div className="section-header">
                <h2>{t('shell.explore')}</h2>
                <Link className="text-link" to="/labs">{t('shell.allLabs')}
                <ArrowRight className="directional" size={17}/>
                </Link>

            </div>
            <LabGrid featured/>
        </section>
    </div>
}