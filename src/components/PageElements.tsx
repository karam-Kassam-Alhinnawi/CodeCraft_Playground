import '../styles/roadmap.css'
import {ArrowRight, ChevronLeft} from 'lucide-react'
import {useTranslation} from 'react-i18next'
import {Link} from 'react-router-dom'
import {courses, progress, type Track} from '../data/catalog'
import {usePlayground} from '../layout/AppLayout'

export function BackLink({to, label}: {to: string, label: string}){
    return(
        <Link to={to} className="text-link back-link">
            <ChevronLeft size={17} className="directional" aria-hidden="true"/>{label}
        </Link>
    )
}

export function useCourseCopy(){
    const {t} = useTranslation()
    return (course: Track) => ({
        title: t(course.titleKey as 'road.title' | 'course.title'),
        intro: t(course.introKey as 'road.intro' | 'course.intro'),
    })
}

export function CourseBanner(){
    const {t, i18n} = useTranslation()
    const {completed} = usePlayground()
    const copy = useCourseCopy()
    const states = courses.map(course => (
        {course, ...progress(course, completed)}))
    const active = states.find(s => s.next && s.count) ?? states.find(s => s.next)
    const language = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'

    return (
        <section className="road-hero">
            <div>
                <strong>
                    {active ? copy(active.course).title : t('road.all')}
                </strong>
                <h2>
                    {active?.next?.content[language].title ?? t('road.review')}
                </h2>
                <p>
                    {active ? t('shell.completed', {done: active.count, total: active.course.lessons.length}) : t('road.complete')}
                </p>

                <Link className="road-cta" to={active?.next?'/lesson/' + active.next.id : '/learn'}>
                {active?t(active.count ? 'course.resume' : 'course.start'):t('course.catalog')}
                <ArrowRight className="directional" size={18}/>
                </Link>
            </div>
            <PathArt/>
        </section>
    )
}

export function PathArt(){
    return(
        <svg className="road-art" viewBox="0 0 340 226" aria-hidden="true">
            <defs>
                <linearGradient id="stone" x2="0.8" y2="1">
                    <stop stopColor="#fff"/>
                    <stop offset="1" stopColor="#bad5ff"/>
                </linearGradient>
                <linearGradient id="blue" x2="0.8" y2="1">
                  <stop stopColor="#649fff"/>
                  <stop offset="1" stopColor="#0037b0"/>
                </linearGradient>
            </defs>
             <path d="M56 172Q-6 133 92 126T175 91Q130 56 255 75" stroke="#548bea" strokeWidth="3" strokeDasharray="5 6" fill="none"/>
      {[[65,166],[170,110],[266,70]].map(([x,y],i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M-51 0v12q0 5 7 9l36 19q8 4 16 0l36-19q7-4 7-9V0Z" fill={i === 2 ? '#0037b0' : '#8db7fa'}/>
          <path d="M-45-7l37-20q8-4 16 0L45-7q13 7 0 14L8 27q-8 4-16 0L-45 7q-13-7 0-14Z" fill={i === 2 ? 'url(#blue)' : 'url(#stone)'} stroke="white" strokeWidth="2"/>
          {i === 0 && <path d="M-16 0l12 8L17-7" stroke="#1d4ed8" strokeWidth="6" strokeLinecap="round" fill="none"/>}
          {i === 1 && <path d="M-8-10L13 0-8 10Z" fill="#1d4ed8"/>}
          {i === 2 && <><path d="M0 0v-52" stroke="white" strokeWidth="5" strokeLinecap="round"/><path d="M2-52q18-12 38 0v24q-20-12-38 0Z" fill="#1d4ed8"/></>}
        </g>
      ))}
      
        </svg> 
    )
}