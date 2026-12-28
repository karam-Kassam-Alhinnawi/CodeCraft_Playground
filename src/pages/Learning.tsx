import { lazy, Suspense, useEffect } from 'react'
import { Album, ArrowLeft, ArrowRight, CheckCircle2, LockKeyhole, Play } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { ChallengeEngine } from '../components/ChallengeEngine'
import { BackLink, PathArt } from '../components/PageElements'
import { Button, Card, LoadingSpinner, ProgressBar } from '../components/ui'
import { courses, loadLesson, lessons, lessonLab, progress } from '../data/catalog'
import { usePlayground, useCourseCopy } from '../layout/preferences'
import { NotFound } from './Overview'
import { cachedChallenge, courseState, rememberLesson } from '../db/storage'
import {XP} from '../engine/xp'

const LessonMarkdown = lazy(() => import('../components/LessonMarkdown'))

export function Learn() {
  const { t } = useTranslation()
  const { completed } = usePlayground()
  const copy = useCourseCopy()
  return (
    <>
      <header className="road-hero">
        <div>
          <h1>{t('road.lead')} <span>{t('road.accent')}</span></h1>
          <p>{t('road.sub')}</p>
        </div>
        <PathArt />
      </header>
      <h2 className="road-heading">{t('course.catalog')}</h2>
      <div className="grid gap-5 md:grid-cols-2">
        {courses.map(course => {
          const { count, next, started} = courseState(course, completed)
          const Icon = course.icon
          const { title, intro } = copy(course)
          return (
            <Link key={course.id} className="road-tile" to={'/learn/' + course.id}>
              <div className="road-meta">
                <span className="road-icon"><Icon /></span>

                {t('course.beginner')} · {t('course.lessons', { total: course.lessons.length })}
              </div>
              <h3>{title}</h3>
              <p>{intro}</p>
              <ProgressBar value={count} max={course.lessons.length} showValue
                label={t('shell.completed', { done: count, total: course.lessons.length })} />
              <strong className="road-link">
                {next ? t(started ? 'road.map' : 'course.view') : t('road.review')}
                <ArrowRight size={18} className="directional" />
              </strong>
            </Link>
          )
        })}
      </div>
    </>
  )
}

export function Course() {
  const {t, i18n} = useTranslation()
  const language = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'
  const {completed} = usePlayground()
  const {courseId} = useParams()
  const course = courses.find(c => c.id === courseId)
  const copy = useCourseCopy()
  if(!course) return <NotFound/>
  const {next, count, started} = courseState(course, completed)
  const {title, intro} = copy(course)

  return (
    <>
      <BackLink to="/learn" label={t('course.catalog')} />
      <header className="road-hero">
        <div>
          <strong>{next ? t('course.beginner') : t('road.complete')}</strong>
          <h1>{title}</h1>
          <p>{intro}</p>
          <Link className="road-cta" to={'/lesson/' + (next ?? course.lessons[0]).id}>
            {next ? t(started ? 'course.resume' : 'course.start') : t('road.review')}
            <ArrowRight className="directional" size={18} />
          </Link>
        </div>
        <PathArt />
      </header>
      <h2 className="road-heading">{t('road.map')}</h2>
      <ProgressBar value={count} max={course.lessons.length} showValue
        label={t('shell.completed', { done: count, total: course.lessons.length })} />


      <ol className="road-list">
        {course.lessons.map((lesson) => {
          const done = completed.includes(lesson.id)
          const active = lesson === next
          const attempts = (lesson.challenges ?? []).reduce((total, item) =>
             total + (cachedChallenge(item.id)?.attempts ?? 0), 0)
          const Icon = done ? CheckCircle2 : active ? Play : LockKeyhole
          const body = (
            <>
              <span className="road-icon"><Icon size={20} /></span>
              <span>
                <small>{String(lessons.indexOf(lesson) + 1).padStart(2, '0')} · {done ? t('done') : active ?
                  t(started ? 'road.current' : 'road.available') : t('road.locked')}
                  {attempts > 0 && <> · {t('practice.attempts')} {attempts}</>}
                  {lesson.durationMinutes && ' · ' + t('road.mins', { n: lesson.durationMinutes })}
                </small>
                <strong>{lesson.content[language].title}</strong>
              </span>
              {(done || active) && <ArrowRight className="directional" size={18} />}
            </>
          )
          return (
            <li key={lesson.id} data-state={done ? 'done' : active ? 'current' : 'locked'}>
              {active || done ? <Link to={'/lesson/' + lesson.id}>{body}</Link> :
                <div aria-disabled="true">{body}</div>}
            </li>
          )
        })}
      </ol>
    </>
  )
}



export function Lesson() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'
  const {completed, completeLesson} = usePlayground()
  const {lessonId} = useParams()
  const copy = useCourseCopy()
  const loaded = loadLesson(lessonId, completed)
  const activeId = loaded?.current?.id === lessonId ? lessonId : undefined
  useEffect(() => {
    if(activeId) rememberLesson(activeId)
  }, [activeId])

 
  if(!loaded) return <NotFound/>

  const { lesson, previous, next, position, course, current, locked } = loaded
  const { title: courseTitle } = copy(course)
  const coursePath = '/learn/' + course.id
  if (locked && current) return (
    <>
      <BackLink to={coursePath} label={courseTitle} />
      <h1>{t('road.locked')}</h1>
      <p>{t('road.unlock')}</p>
      <Link className="road-cta" to={'/lesson/' + current.id}>{current.content[language].title}</Link>
    </>
  )
  const { title, markdown } = lesson.content[language]
  const done = completed.includes(lesson.id)
  const lab = lessonLab(lesson)
  const courseIndex = courses.indexOf(course)
  const after = courses[courseIndex + 1]
  const before = courses[courseIndex - 1]
  const number = lessons.indexOf(lesson) + 1
  const nextCourseLesson = after && (progress(after, completed).next ?? after.lessons[0])
  const text = (key: string) => i18n.getResource(language, 'translation', key) as string

  return (
    <>
      <BackLink to={coursePath} label={courseTitle} />
      <p className="lesson-position">
        {t('pathway.step', {n: number, total: lessons.length})} · {t('road.mins', {n: lesson.durationMinutes})} · <bdi dir="ltr">+{XP.lesson} XP</bdi>
      </p>
      <h1>{title}</h1>
      <Card className="panel reading lesson-panel">
        <Suspense fallback={<LoadingSpinner label={title} />}>
          <LessonMarkdown markdown={markdown} />
        </Suspense>
        <small className='font-bold text-primary'>{t('pathway.reward', {base: XP.challenge, bonus: XP.firstAttempt})}</small>
        {lesson.challenges?.map(({ id, activity, instructionsKey, hints }) => activity.kind === "quiz" && (
          <ChallengeEngine key={id} lessonId={lesson.id} challengeId={id} hints={hints} quiz={activity} instructionsKey={instructionsKey} />
        ))}
        {lab && <section className="grid gap-2 rounded-2xl border border-secondary-container bg-[var(--selected)] p-4">
            <h2 className="flex items-center gap-2 text-primary">
              <lab.icon size={22} aria-hidden="true"/>{t(`lab.${lab.id}.name`)}
            </h2>
            <p>{text(lab.task)}</p>
            {lab.criteria.map(key => <p key={key} className="text-sm text-secondary">{text(key)}</p>)}
            <Link className="text-link justify-self-start py-2" to={lab.to}>
              {t('pathway.open')} <ArrowRight className="directional" size={17} />
            </Link>
        </section>}
        <div className="lesson-actions">
          <Button disabled={done} onClick={() => completeLesson(lesson.id)}>
            {done && <CheckCircle2 size={18} aria-hidden="true" />}
            {done ? t('done') : t('course.finish')}
          </Button>
        </div>
        
        <nav className="lesson-nav" aria-label={courseTitle}>
          {position === 1 && before && <Link className="text-link" to={'/learn/' + before.id}>
           <ArrowLeft size={17} className="directional"/> {t('pathway.prev')}
              </Link>}

          {previous && (
            <Link rel="prev" className="text-link" to={'/lesson/' + previous.id}>
              <ArrowLeft size={17} className="directional" aria-hidden="true"/>
              {previous.content[language].title}
            </Link>
          )}

          {next ? (
            <Link rel="next" className="text-link" to={'/lesson/' + next.id}>
              {t('course.next')} <ArrowRight size={17} className="directional" />
            </Link>
          ) : !done ? (
            position < course.lessons.length && <small>{t('road.unlock')}</small>
          ) : current ? (
            <Link className="text-link" to={'/lesson/' + current.id}>{t('course.resume')}</Link>
          ) : nextCourseLesson ? (
            <Link rel="next" className="text-link" to={'/lesson/' + nextCourseLesson.id}>
              {t('pathway.next')} · {copy(after).title} <ArrowRight size={17} className="directional"/>
            </Link>
          ) : (
            <Link className="text-link" to={completed.length === lessons.length ? '/dashboard' : '/learn'}>
              {t(completed.length === lesson.length ? 'shell.return' : 'road.all')}
            </Link>
          )
          
          }
        </nav>
      </Card>
    </>
  )
}
