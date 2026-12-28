import { scenarios, scenarioFor } from '../data/contextScenarios'
import { ContextReview } from './ContextReview'
import { workshop, type ExerciseId } from '../engine/contextEvaluation'
import { useEffect, useRef, useState, useEffectEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowDown, ArrowUp, Building2, ClipboardList, FileText, Flag, GripVertical, Layers,
  MessageCircle, Minus, Palette, Plus, RotateCcw, Shuffle, TriangleAlert,
} from 'lucide-react'
import { Button, ProgressBar } from './ui'
import { useContextTokens } from './useContextTokens'
import { vocabularies, type Encoding } from '../engine/tokenizer'
import '../styles/context-cards.css'

const icons = {
  requirements: ClipboardList, company: Building2, brand: Palette, example: FileText,
  feedback: MessageCircle, irrelevant: Shuffle, conflict: TriangleAlert,
}
type Id = keyof typeof icons
const ids = Object.keys(icons) as Id[]
type Zone = 'available' | 'selected'
type Board = Record<Zone, Id[]>
type Target = { zone: Zone; before?: Id }
type Drag = { id: Id; pointer: number; x: number; y: number; target?: Target }
function freshBoard(id: ExerciseId): Board {
  const scenario = scenarioFor(id)
  return { available: scenario ? Object.keys(scenario.cards) as Id[] : ids, selected: [] }
}

function insert(board: Board, id: Id, { zone, before }: Target): Board {
  if (before === id) return board
  const next = {
    available: board.available.filter(item => item !== id),
    selected: board.selected.filter(item => item !== id),
  }
  next[zone].splice(before ? next[zone].indexOf(before) : next[zone].length, 0, id)
  return next
}

export function ContextCards({preset = 'agency'}: {preset?: ExerciseId}) {
  const { t, i18n } = useTranslation()
  const [exercise, setExercise] = useState<ExerciseId>(preset)
  const [flagged, setFlagged] = useState<Id[]>([])
  const [resetId, setResetId] = useState(0)
  const [board, setBoard] = useState(() => freshBoard(exercise))
  const [encoding, setEncoding] = useState<Encoding>('o200k_base')
  const [capacity, setCapacity] = useState(256)
  const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'
  const scenario = scenarioFor(exercise)
  const titleOf = (id: Id) => scenario?.cards[id].title[lang] ?? t(`cards.${id}`)
  const bodies = ids.map(id => scenario?.cards[id].body[lang] ?? t(`cards.${id}Body`))
  const context = board.selected.map(id => bodies[ids.indexOf(id)]).join('\n\n')
  const { used, individual, failed, reload } = useContextTokens(encoding, bodies, context)
  const format = new Intl.NumberFormat(i18n.resolvedLanguage)
  const left = used === undefined ? undefined : capacity - used
  const status = left === undefined ? (failed ? t('tokens.failed') : t('tokens.loading')) :
    left === 0 ? t('windowMeter.full') :
      t(left < 0 ? 'windowMeter.over' : 'windowMeter.left', { n: format.format(Math.abs(left)) })
  const [drag, setDrag] = useState<Drag>()
  const [message, setMessage] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const pointer = useRef<Drag | undefined>(undefined)

  function move(id: Id, target: Target, focus = false) {
    const next = insert(board, id, target)
    setBoard(next)
    setMessage(t('cards.moved', {
      name: titleOf(id), zone: t(`cards.${target.zone}`),
      position: next[target.zone].indexOf(id) + 1,
    }))
    if (focus) requestAnimationFrame(() =>
      root.current?.querySelector<HTMLButtonElement>(`[data-card="${id}"] .context-toggle`)?.focus())
  }

  const dropCard = useEffectEvent(move)
  const dragging = drag?.pointer
  useEffect(() => {
    if (dragging === undefined) return
    function cancel() {
      pointer.current = undefined
      setDrag(undefined)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') cancel()
    }
    function locate(x: number, y: number): Target | undefined {
      const area = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-zone]')
      if (!area || !root.current?.contains(area)) return
      const zone = area.dataset.zone as Zone
      const rows = Array.from(area.querySelectorAll<HTMLElement>('[data-card]'))
      const before = rows.find(row => {
        if (row.dataset.card === pointer.current?.id) return false
        const rect = row.getBoundingClientRect()
        return y < rect.top + rect.height / 2
      })
      return { zone, before: before?.dataset.card as Id | undefined }
    }
    function track(event: PointerEvent) {
      const current = pointer.current
      if (!current || event.pointerId !== current.pointer) return
      current.x = event.clientX
      current.y = event.clientY
    }
    function drop(event: PointerEvent) {
      const current = pointer.current
      if (!current || event.pointerId !== current.pointer) return
      const target = locate(event.clientX, event.clientY)
      if (target) dropCard(current.id, target)
      cancel()
    }
    let frame = 0
    function paint() {
      const current = pointer.current
      if (!current) return
      const { x, y } = current
      const edge = 95
      if (y < edge || y > window.innerHeight - edge) window.scrollBy(0, y < edge ? -10 : 10)
      const target = locate(x, y)
      setDrag(prev => prev && prev.x === x && prev.y === y &&
        prev.target?.zone === target?.zone && prev.target?.before === target?.before
        ? prev : { ...current, target })
      frame = requestAnimationFrame(paint)
    }
    frame = requestAnimationFrame(paint)
    window.addEventListener('pointermove', track)
    window.addEventListener('pointerup', drop)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', escape)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', track)
      window.removeEventListener('pointerup', drop)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('keydown', escape)
    }
  }, [dragging])

  return (
    <div className="context-board" ref={root}>
      <header className="context-brief">
        <div>
          <label className="context-exercise">
            {t('review.exercise')}
            <select value={exercise} onChange={event => {
              const next = event.target.value as ExerciseId
              setExercise(next)
              setBoard(freshBoard(next))
              setMessage('')
              pointer.current = undefined
              setDrag(undefined)
              setFlagged([])
            }}>
              <optgroup label={lang === 'ar' ? 'سيناريوهات عملية' : 'Real-world scenarios'}>
                {Object.entries(scenarios).map(([id, item]) =>
                  <option key={id} value={id}>{item.title[lang]}</option>)}
              </optgroup>
              <optgroup label={lang === 'ar' ? 'ورشة خطوة' : 'Khatwa workshop'}>
              {Object.keys(workshop).map(value => {
                const id = value as keyof typeof workshop
                return <option key={id} value={id}>{t(`review.${id}`)}</option>
              })}
              </optgroup>
            </select>
          </label>
          <strong>{scenario?.brief[lang] ?? t(`review.${exercise as keyof typeof workshop}Brief`)}</strong>
          <p>{t('review.guide')}</p>
          <p>{t('cards.guide')}</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => { setBoard(freshBoard(exercise)); setFlagged([]); setResetId(n => n + 1); setMessage(t('cards.resetDone')) }}>
          <RotateCcw size={16} />{t('editor.reset')}
        </Button>
      </header>
      <div className="context-settings">
        <label>{t('tokens.encoding')}
          <select dir="ltr" value={encoding} onChange={event => {
            reload()
            setEncoding(event.target.value as Encoding)
          }}>
            {Object.keys(vocabularies).map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label>{t('windowMeter.title')}
          <select value={capacity} onChange={event => setCapacity(Number(event.target.value))}>
            {[128, 256, 512, 1024, 4096, 8192, 32768, 131072, 1000000].map(n =>
              <option value={n} key={n}>{format.format(n)}</option>)}
          </select>
        </label>
        {failed && <Button variant="outline" onClick={reload}>{t('tokens.retry')}</Button>}
      </div>
      <details className="context-preview">
        <summary>{t('cards.preview')}</summary>
        <p>{t('cards.countNote')}</p>
        <div dir="auto">{context || t('cards.drop')}</div>
      </details>
      <div className="context-budget" data-state={left === undefined ? 'pending' :
        left < 0 ? 'over' : left === 0 ? 'full' : 'ready'}>
        <div role="status" aria-atomic="true">
          <span>{t('windowMeter.used')} <bdi dir="ltr">{used === undefined ? '—' : format.format(used)} / {format.format(capacity)}</bdi></span>
          <strong>{status}</strong>
        </div>
        <ProgressBar value={used ?? 0} max={capacity} aria-label={t('windowMeter.title')}
          aria-valuetext={status} aria-hidden={used === undefined} />
      </div>
      <ContextReview key={exercise + resetId} exercise={exercise} selected={board.selected}
        flagged={flagged} used={failed ? undefined : used} capacity={capacity} encoding={encoding} />
      <span className="sr-only" role="status">{message}</span>
      <div className="context-lanes">
        {(['available', 'selected'] as const).map(zone => {
          const selected = zone === 'selected'
          const rows = board[zone]
          const target = drag?.target?.zone === zone ? drag.target : undefined
          return (
            <section key={zone} data-zone={zone} data-over={!!target} aria-label={t(`cards.${zone}`)}>
              <h2>{t(`cards.${zone}`)} <span>{rows.length}</span></h2>
              {!rows.length && <div className="context-empty">
                <Layers size={30} />{t(selected ? 'cards.drop' : 'cards.all')}
              </div>}
              {rows.map((id, i) => {
                const Icon = scenario ? FileText : icons[id]
                const title = titleOf(id)
                return (
                  <article key={id} data-card={id} data-moving={drag?.id === id}
                    data-before={target?.before === id}
                    onPointerDown={event => {
                      if (event.button !== 0 || !event.isPrimary || pointer.current) return
                      const origin = event.target as Element
                      if (origin.closest('button') || (event.pointerType === 'touch' && !origin.closest('.context-grip'))) return
                      event.currentTarget.setPointerCapture(event.pointerId)
                      const start = { id, pointer: event.pointerId, x: event.clientX, y: event.clientY }
                      pointer.current = start
                      setDrag({ ...start })
                    }}>
                    <div className="context-row">
                      <span className="context-grip" aria-hidden="true"><GripVertical size={19} /></span>
                      <Icon className={scenario ? undefined : "context-icon"} size={20} aria-hidden="true" />
                      <h3>{title}</h3>
                      <Button className="context-toggle" variant="outline" size="sm"
                        aria-label={t(selected ? 'cards.remove' : 'cards.add') + ' · ' + title}
                        onClick={event => move(id, { zone: selected ? 'available' : 'selected' }, event.detail === 0)}>
                        {selected ? <Minus size={17} /> : <Plus size={17} />}
                      </Button>
                    </div>
                    <p>{bodies[ids.indexOf(id)]}</p>
                    <div className="context-order">
                      <span className="context-count">{t('tokens.count')} · {individual?.[ids.indexOf(id)] ?? '—'}</span>
                      <Button size="sm" variant="ghost" className="context-flag"
                        aria-label={t('review.flag') + ' · ' + title} aria-pressed={flagged.includes(id)}
                        onClick={() => setFlagged(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id])}>
                        <Flag size={15} />{t(flagged.includes(id) ? 'review.flagged' : 'review.flag')}
                      </Button>
                      {selected && <>
                      <span>{i + 1} / {rows.length}</span>
                      <Button size="sm" variant="ghost" disabled={!i} aria-label={t('practice.up') + ' · ' + title}
                        onClick={() => move(id, { zone, before: rows[i - 1] })}><ArrowUp size={17} /></Button>
                      <Button size="sm" variant="ghost" disabled={i === rows.length - 1} aria-label={t('practice.down') + ' · ' + title}
                        onClick={() => move(id, { zone, before: rows[i + 2] })}><ArrowDown size={17} /></Button>
                      </>}
                    </div>
                  </article>
                )
              })}
              {target && !target.before && <div className="context-end" />}
            </section>
          )
        })}
      </div>
      {drag && <div className="context-float" aria-hidden="true" style={{
        left: Math.max(8, Math.min(drag.x - 100, window.innerWidth - 220)), top: drag.y - 24,
      }}>{titleOf(drag.id)}</div>}
    </div>
  )
}
