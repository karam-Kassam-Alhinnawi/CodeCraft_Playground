import {useEffect, useState, useSyncExternalStore, useSynsExternalStore} from 'react'
import {useTranslation} from 'react-i18next'
import {Link} from 'react-router-dom'
import {BookOpen, Crosshair, GraduationCap, Layers, Medal, X, Zap} from 'lucide-react'
import {onAward, readXP, subscribeXP} from '../db/storage'
import {activites, XP, type Activity} from '../engine/xp'
import {Card} from './ui'
import '../styles/xp.css'

const icons = {lesson: BookOpen, challenge: Medal, firstAttempt: Crosshair, module: Layers, course: GraduationCap}

export function XPBadge(){
    const {t} = useTranslation()
    const {total} = useSyncExternalStore(subscribeXP, readXP)
    const [reward, setReward] = useState<{amount: number; types: Activity[]}>()

    useEffect(() => onAward((before, after) => {
        setReward({
            amount: after.total - before.total,
            types: activites.filter(type => after.count[type] > before.count[type])
        })
    }), [])

    useEffect(() => {
        if(!reward) return
        const timer = window.setTimeout(() => setReward(undefined), 4500)
        return () => window.clearTimeout(timer)
    }, [reward])

    return (
        <>
         <Link to="/achievements" className="xp-badge" title={t('xp.open')}
         aria-label={t('xp.open') + '·' + total + 'XP'} >
            <Zap size={17} fill="currentColor" aria-hidden="true"/>
            <bdi dir="ltr">{total} XP</bdi>
         </Link>

         <div role="status" aria-atomic="true" className="xp-feedback">
            {reward && <div className="xp-toast">
                <strong>
                    <bdi dir="ltr">
                   +{reward.amount} XP
                    </bdi>
                </strong>
                <span>{reward.types.map(type => t(`xp.${type}`)).join('·')}</span>
                <button type="button" aria-label={t('xp.close')} onClick={() => setReward(undefined)}>
                    <X size={17} aria-hidden="true"/>
                </button>
            </div>
                
            }
         </div>
        </>
    )
}

export function XPBreakdown() {
    const {t} = useTranslation()
    const {total, count} = useSyncExternalStore(subscribeXP, readXP)
    return (
        <Card className="panel xp-panel">
            <div className="xp-heading">
                <h2>{t('xp.title')}</h2>
                <strong>
                    <Zap size={21} fill="currentColor" aria-hidden="true"/>
                    <bdi dir="ltr">{total} XP</bdi>
                </strong>
            </div>
            <dl>
                {activites.map(type => {
                    const Icon = icons[type]
                    return (
                        <div className="xp-row" key={type}>
                            <dt>
                                <Icon size={18} aria-hidden="true"/>
                                {t(`xp.${type}`)}
                            </dt>
                            <dd>
                                <bdi dir="ltr">
                                    {count[type]} x {XP[type]}
                                </bdi>
                                <strong>
                                    <bdi dir="ltr">
                                        {count[type] * XP[type]} XP
                                    </bdi>
                                </strong>
                            </dd>
                        </div>
                    )
                })}
            </dl>
            <p>{t('xp.rule')}</p>
        </Card>
    )
}