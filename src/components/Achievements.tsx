import {useEffect, useState, useSyncExternalStore} from 'react'
import {useTranslation} from 'react-i18next'
import {Link} from 'react-router-dom'
import {ArrowRight, BookOpenCheck, CheckCircle2, Flame, Layers, LockKeyhole, MessageSquareText, Trophy, Workflow, X} from 'lucide-react'
import {onUnlock, readAchievements, subscribeAchievements} from '../db/achievementStore'
import {badgeIds, targets, validUnlockDate, type BadgeId} from '../engine/achievements'
import {ProgressBar} from './ui'
import '../styles/achievement.css'

const badges = {
    'first-lesson': {icon: BookOpenCheck, to: '/learn'},
    'first-prompt': {icon: MessageSquareText, to: '/labs/prompt'},
    'five-challenges': {icon: Trophy, to: '/labs'},
    'first-workflow': {icon: Workflow, to: '/labs/agents'},
    'first-module': {icon: Layers, to: '/learn'},
    'seven-day-streak': {icon: Flame, to: '/dashboard'}
}

export function AchievementNotice(){
    const {t} = useTranslation()
    const [ids, setIds] = useState<BadgeId[]>([])
    useEffect(() => onUnlock(added => setIds(previous => [...new Set([...previous, ...added])])), [])
    useEffect(() => {
        if(!ids.length) return
        const timer = window.setTimeout(() => setIds([]), 5000)
        return () => window.clearTimeout(timer)
    }, [ids])

    return (
        <div role="status" aria-atomic="true" className="badge-notices">
            {ids.length > 0 && <div className="badge-toast">
              <Trophy aria-hidden="true"/>
              <Link to="/achievements" title={t('badges.open')} onClick={() => setIds([])}>
               <small>{t('badges.notice')}</small>
               <strong>{ids.map(id => t(`badges.${id}.title`)).join(' · ')}</strong>
              </Link>   
              <button type="button" aria-label={t(`badges.close`)} onClick={() => setIds([])}>
                <X size={18} aria-hidden="true"/>
              </button>
            </div>}
        </div>
    )
}

export function AchievementGrid() {
    const {t, i18n} = useTranslation()
    const {unlocked, values, activeToday, current} = useSyncExternalStore(subscribeAchievements, readAchievements)
    const earned = badgeIds.filter(id => unlocked[id]).length
    const format = new Intl.DateTimeFormat(i18n.resolvedLanguage, {dateStyle: 'medium'})
    return (
        <section className="badge-collection" aria-label={t('badges.collection')}>
            <div className="badge-summary">
                <div>
                    <h2>{t('badges.collection')}</h2>
                    <ProgressBar value={earned} max={badgeIds.length} label={t('badges.count', {earned, total: badgeIds.length})} />

                </div>

                <div className="streak-status">
                    <Flame size={26} aria-hidden="true"/>
                    <div>
                        <strong>
                            {t('badges.current')} · {t('badges.days', {count: current})}
                        </strong>
                        <small>
                            {t(activeToday ? 'badges.active' : 'badges.waiting')}
                        </small>
                    </div>
                </div>
            </div>
            <p className="streak-rule">{t('badges.rule')}</p>
            <div className="badge-grid">
                {badgeIds.map(id => {
                    const {icon: Icon, to} = badges[id]
                    const date = unlocked[id]
                    const Status = date ? CheckCircle2 : LockKeyhole 
                    const amount = id === 'seven-day-streak' ? current : values[id]

                    return (
                        <article key={id} className="study-badge" data-badge={id} data-earned={Boolean(date)}>
                            <div className="badge-head">
                                <span className="badge-symbol">
                                    <Icon size={24} aria-hidden="true" />
                                </span>
                                <span className="badge-state">
                                    <Status size={14} aria-hidden="true" />
                                    {t(date ? 'badges.unlocked' : 'badges.locked')}
                                </span>
                            </div>

                            <h3>{t(`badges.${id}.title`)}</h3>
                            <p>{t(`badges.${id}.body`)}</p>
                            { date ? (validUnlockDate(date) && <time dateTime={date}>{format.format(new Date(date))}</time>)
                            : <Link to={to} className="badge-next" aria-label={t(`badges.${id}.title`)}>
                                <bdi dir="ltr">
                                    {amount} / {targets[id]}
                                </bdi>
                                <ProgressBar value={amount} max={targets[id]} aria-label={t(`badges.${id}.title`)} />
                                <ArrowRight size={17} className="directional" aria-hidden="true"/>
                            </Link>    
                        }
                        </article>
                    )
                })}
            </div>
        </section>
    )
}

