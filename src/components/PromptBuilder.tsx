import {useRef, useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Check, Clipboard, PenLine, RotateCcw, Sparkles, Undo2} from 'lucide-react'
import {Button, Card, ProgressBar, Textarea} from './ui'
import '../styles/prompt-builder.css'

const parts = ['role', 'task', 'context', 'constraints', 'examples', 'format'] as const 
export type Draft = Partial<Record<typeof parts[number], string>>

export function PromptBuilder({draft, setDraft, onEdit}: {
    draft: Draft;
    setDraft: (value: Draft) => void
    onEdit: (prompt: string) => void
}) {
    const {t} = useTranslation()
    const [previous, setPrevious] = useState<Draft>()
    const [notice, setNotice] = useState<{value: string; key: 'copied' | 'manual'}>()
    const preview = useRef<HTMLTextAreaElement>(null)
    const revision = useRef(0)
    const filled = parts.filter(part => draft[part]?.trim())
    const prompt = filled.map(part => t(`builder.${part}`) + ':\n' + draft[part]?.trim()).join('\n\n')
    const hasInput = parts.some(part => draft[part])
    const status = notice?.value === prompt ? notice?.key : undefined 

    function update(next: Draft, remember = false){
        revision.current++
        setPrevious(remember && hasInput ? draft : undefined)
        setNotice(undefined)
        setDraft(next)
    }

    function example(){
        const sample: Draft = {}
        for (const part of parts) sample[part] = t(`builder.${part}Sample`)
            update(sample, true)
    }

    async function copy(){
        const id = ++revision.current;
        try{
            await navigator.clipboard.writeText(prompt)
            if(revision.current === id) setNotice({value: prompt, key:'copied'})
        } catch {
             if(revision.current !== id || preview.current?.value !== prompt) return
             preview.current.focus()
             preview.current.select()
             setNotice({value: prompt,key:'manual'}) 
         }
    }

    return (
        <div className="prompt-builder">
          <Card className="builder-form">
            <div className="builder-tools">
                <Button size="sm" variant="secondary" onClick={example}>
                    <Sparkles size={16}/>
                    {t('builder.example')}
                </Button>
                <Button size="sm" variant="ghost" disabled={!hasInput} onClick={() => update({}, true)}>
                    <RotateCcw size={16}/> {t('editor.reset')}
                </Button>

                {previous && (
                    <Button size="sm" variant="ghost" onClick={() => update(previous)}>
                        <Undo2 className="directional" size={16} />
                        {t('editor.undo')}
                    </Button>
                )}
            </div>

            <p>{t('builder.guide')}</p>
            <div className="builder-fields">
                {parts.map((part, index) => (
                    <Textarea key={part} name={part} dir="auto" rows={3}
                     label={<><span className="builder-number" aria-hidden="true">{index+1}</span>
                     {t(`builder.${part}`)} 
                     </>} placeholder={t(`builder.${part}Tip`)} value={draft[part] ?? ''}
                     onChange={event => update({...draft, [part]: event.target.value})}
/>
                ))}
            </div>
          </Card>


          <section className="builder-preview">
            <ProgressBar value={filled.length} max={parts.length} label={
                <>
                 {t('builder.progress')} · <bdi dir="ltr">{filled.length} / {parts.length}</bdi>
                </>
            }/>

            <Textarea ref={preview} readOnly rows={12} label={t('builder.preview')}
            placeholder={t('builder.empty')} value={prompt}/>

            <div className="builder-tools">
              <Button disabled={!prompt} onClick={copy}>
                 {/* {status === 'copied' ? <Check size={17}/> : <Clipboard size={17}/> {t('editor.copy')} } */}
              </Button>
              <Button variant="outline" disabled={!prompt} onClick={() => onEdit(prompt)}>
                <PenLine size={17}/> {t('builder.edit')}
              </Button>
            </div>            
            <div role="status">{status && t(`editor.${status}`)}</div>
          </section>

        </div>
    )


} 