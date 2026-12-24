import {useTranslation} from 'react-i18next'
import {Link, NavLink, useLocation, useMatch} from 'react-router-dom'
import {GraduationCap} from 'lucide-react'
import {ProgressBar} from '../components/ui'
import {labs, lessons} from '../data/catalog'
import {navigation, sectionFor} from './navigation'

export function Brand(){
    return(
        <Link className="brand" to="/dashboard" aria-label="CodeCraft Playground" lang="en" dir="ltr">
            <img src="/logo.jpg" alt="" width="42" height="42"/>
            <span>CodeCraft <small>Playground</small></span>
        </Link>
    )
}

function SectionLink({item}: {item: typeof navigation[number]}){
    const {t} = useTranslation()
    const {pathname} = useLocation()
    const active = sectionFor(pathname) === item.id
    const exact = useMatch('/' + item.id)

    return(
        <Link 
        to={'/' + item.id}
        className="section-link"
        aria-current={active ? (exact ? 'page' : 'location') : undefined}
        title={t(`nav.${item.id}`)}>
            <item.icon aria-hidden="true"/>
            <span>{t(`nav.${item.id}`)}</span>
        </Link>
    )
}

export function Sidebar({count}: {count: number}) {
    const {t} = useTranslation()
    return(
        <aside id="sidebar" className="sidebar">
            <Brand/>
            <nav className="sections" aria-label={t('nav.main')}>
                {navigation.slice(0,-1).map((item) => <SectionLink key={item.id} item={item} />)}
            </nav>
            <nav className="lab-shortcuts" aria-label={t('nav.quick')}>
                <h2>{t('nav.quick')}</h2>
                {labs.map(({id, icon: Icon}) => (
                    <NavLink key={id} to={`/labs/${id}`} className={`shortcut tone-${id}`}>
                        <Icon aria-hidden="true"/>
                        {t(`lab.${id}.name`)}
                    </NavLink>
                ))}
            </nav>
            <div className="sidebar-footer">
                <Link className="side-progress" to="/achievements">
                  <div>
                     <GraduationCap aria-hidden="true"/> {t('shell.progress')}
                  </div>
                  <ProgressBar value={count} max={lessons.length} aria-label={t('progressLabel')}/>
                  <small>
                    {t('shell.completed', {total: lessons.length, done: count})}
                  </small>
                </Link>
                <SectionLink item={navigation[4]}/>
            </div>
        </aside>
    )
}

export function MobileNavigation(){
    const {t} = useTranslation()
    return(
        <nav className="mobile-nav" aria-label={t('nav.main')}>
            {navigation.map((item) => <SectionLink key={item.id} item={item} /> )}
        </nav>
    )
}