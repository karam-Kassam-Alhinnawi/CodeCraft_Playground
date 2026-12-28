import type {Exercise} from '../engine/promptAnalysis'
import { PromptComparison } from './PromptComparison'
import {useMemo, useRef, useState} from 'react'
import {useTranslation} from 'react-i18next'
import {ArrowUpRight, Check, Clipboard, ClipboardList, FileText, Lightbulb, RotateCcw, Undo2, Waypoints} from 'lucide-react'
import {PromptAnalysis} from './PromptAnalysis'
import {PromptBuilder, type Draft} from './PromptBuilder'
import {Button, Card, Tabs, Textarea} from './ui'
import '../styles/prompt-editor.css'
import {db, type SavedPrompt} from '../db/database'
import {OpenExperiment, SaveExperiment} from './Experiments'


const templates = [
  ['quiz', ClipboardList],
  ['explain', Lightbulb],
  ['notes', FileText],
  ['build', Waypoints],
] as const

function measure(text: string, language: string){
    if(typeof Intl.Segmenter !== 'function') {
      return {
        characters: Array.from(text).length,
        words: text.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu)?.length ?? 0,
      }
    }

    let characters = 0
    let words = 0
    const clusters = new Intl.Segmenter(language, {granularity: 'grapheme'})
    const tokens = new Intl.Segmenter(language, {granularity: 'word'})
    for (const part of clusters.segment(text)) if (part.segment) characters++
    for (const part of tokens.segment(text)) if (part.isWordLike) words++
    return {characters, words}
}

export function PromptEditor({preset} : {preset?: Exercise}) {
  return <OpenExperiment table={db.savedPrompts}> 
  {initial => <Editor initial={initial} preset={preset} />} 
  </OpenExperiment>
}

function Editor({initial, preset}: {initial?: SavedPrompt; preset?: Exercise}) {
  const {t, i18n} = useTranslation()
  const [draft, setDraft] = useState<Draft>(initial?.draft ??{})
  const [exercise, setExercise] = useState<Exercise | "">(initial?.exercise ?? preset ?? "")
  const [mode, setMode] = useState<string>(initial?.mode ?? (initial  && !initial.draft ? 'editor' : 'builder'))
  const [text, setText] = useState(initial?.text ?? "")

  const [previous, setPrevious] = useState<string>()
  const [status, setStatus] = useState<'copied' | 'manual' | null>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const revision = useRef(0)

  const language = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'
  const counts = useMemo(() => measure(text, language), [text, language])

  function update(value: string, remember = false) {
    revision.current++
    setPrevious(remember && text && text !== value ? text: undefined)
    setStatus(null)
    setText(value)
  }

  function replace(value: string, remember = true){
    update(value, remember)
    const current = revision.current
    requestAnimationFrame(() => {
      if(current !== revision.current) return
      const input = field.current
      if(!input) return
      input.focus()
      const slot = value.match(/\[[^\]]+\]/)
      const start = slot?.index ?? value.length
      input.setSelectionRange(start, start + (slot?.[0].length ?? 0))
    })
  }

  async function copy(){
    const current = ++revision.current
    try {
      await navigator.clipboard.writeText(text)
      if(current === revision.current) setStatus('copied')
    } catch {

      if(current !== revision.current) return 
      field.current?.focus()
      field.current?.select()
      setStatus('manual')
  
    }
  }

  const editor = (
    <div className="prompt-workspace">
      <Card className="prompt-sheet">
        <Textarea ref={field} label={t('editor.label')} dir="auto" rows={10} value={text}
        placeholder={t('editor.placeholder')} onChange={event => update(event.target.value)}/>
        <dl className="prompt-counts">
          {(['characters', 'words'] as const).map(key => (
            <div key={key}> 
              <dt>
                 {t(`editor.${key}`)}
              </dt>
              <dd>
                {counts[key].toLocaleString(language)}
              </dd>
            </div>
          ))}
        </dl>

        <div className="prompt-actions">
          <Button onClick={copy} disabled={!text.trim()}>
            {status==='copied' ? <Check size={17}/> : <Clipboard size={17} />}
            {t('editor.copy')}
          </Button>

          <Button variant="outline" disabled={!text} onClick={() => replace("")}>
            <RotateCcw size={16}/>
            {t('editor.reset')}
          </Button>

          {previous !== undefined && (
            <Button variant="ghost" onClick={() => replace(previous, false)}>
              <Undo2 className="directional" size={16} />
              {t('editor.undo')}
            </Button>
          )}

        </div>

        <div role="status">{status && t(`editor.${status}`)}</div>

      </Card>

      <section className="prompt-templates">
        <h2>{t('editor.templates')}</h2>
        <p>{t('editor.guide')}</p>
        {templates.map(([name, Icon]) => (
          <button type="button" key={name} onClick={() => replace(t(`editor.${name}Text`))}>
            <Icon size={20} aria-hidden="true"/>
            {t(`editor.${name}`)}
            <ArrowUpRight className="directional" size={16} aria-hidden="true"/>
          </button>
        ))}
      </section>
      
    </div>
  )

 
  function editPrompt(value: string){
    setMode('editor')
    replace(value)
    requestAnimationFrame(() => field.current?.scrollIntoView({block: 'center'}))
  }

  return (
    <>
     <div hidden={mode==='compare'}>
       <PromptAnalysis exercise={exercise} setExercise={setExercise} prompt={mode === 'editor' ? text :
        [draft.role, draft.task, draft.context, draft.constraints, draft.format].join('\n')}/>
     </div>
     <div className={mode === 'compare' ? 'hidden' : 'my-3 flex justify-end'}>
       <SaveExperiment initial={initial} item={{kind: 'prompt', content: {
        text, draft, exercise, mode: mode === 'editor' ? 'editor' : 'builder',
       }}} disabled={mode === 'editor' ? !text.trim() : !Object.values(draft).some(value=>value?.trim())} />
     </div>
     <Tabs label={t('builder.mode')} value={mode} onValueChange={setMode}
     items={[
      {id: 'builder', label: t('builder.title'), content: <PromptBuilder draft={draft} setDraft={setDraft} onEdit={editPrompt} />},
      {id: 'editor', label: t('builder.editor'), content: editor},
      {id: 'compare', label: t('compare.title'), content: (
        <PromptComparison exercise={exercise || 'airport'} setExercise={setExercise} editor={text} draft={draft}/>
      )},
     ]} />
    </>
  )


}