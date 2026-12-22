import {ArrowRight, BookOpen, Check, ChevronLeft, Sparkles} from 'lucide-react'
import {useTranslation} from 'react-i18next'
import {Link} from 'react-router-dom'
import {courseId, lessons} from '../data/catalog'
import {usePlayground} from '../layout/AppLayout'

export function BackLink({to, label}: {to: string, label: string}){
    return(
        <Link to={to} className="text-link back-link">
            <ChevronLeft size={17} className="directional" aria-hidden="true"/>{label}
        </Link>
    )
}

export function CourseBanner({catalog = false}:{catalog?:boolean}){
    const {t} = useTranslation();
    const {completed} = usePlayground()
    const next = lessons.find((lesson) => !completed.includes(lesson.id))
    const showCourse = catalog || !next
    const destination = showCourse ? '/learn/' + courseId : '/lesson/' + next.id
    const action = showCourse ? t('course.view') : completed.length ? t('course.resume') : t('course.start')

    return(
        <section className="course-banner">
            <div className="course-copy">
                <p className="course-meta">
                    <BookOpen size={17} aria-hidden="true"/>
                    {t('course.beginner')}
                    <span aria-hidden="true">·</span>
                    {t('course.lessons'), {total: lessons.length}}
                    {!next && <Check size={18} aria-label={t('done')}/> }
                    
                </p>
                <h2>{t('course.title')}</h2>
                <p>{t('course.intro')}</p>
                <Link className="banner-button" to={destination}>
                  {action} <ArrowRight className="directional" size={18} aria-hidden="true"/>
                </Link>

            </div>
            <div className="course-art" aria-hidden="true">
                <div className="glass-stack" >
                   <span/><span/><span><Sparkles/></span>
                </div>
                <i/><i/><i/>
            </div>
        </section>
    )

}