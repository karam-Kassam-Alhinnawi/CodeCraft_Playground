import { TokenExercises } from './TokenExercises'
import { CostCalculator } from './CostCalculator'
import { ContextWindow } from './ContextWindow'
import { TokenView } from './TokenView'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRightLeft, RotateCcw } from 'lucide-react'
import { vocabularies, type Encoding } from '../engine/tokenizer'
import type { Reply, Request } from '../engine/tokenizer.worker'
import { Button, Card, LoadingSpinner, Textarea, Tabs } from './ui'
import '../styles/tokenizer.css'

const sample = 'Hello, CodeCraft! مرحباً بالعالم 👋'
type Mode = 'text' | 'ids'

export function TokenizerLab() {
  const { t } = useTranslation()
  const [mode, setMode] = useState('lab')
  const [encoding, setEncoding] = useState<Encoding>('o200k_base')
  const [source, setSource] = useState<{ mode: Mode; input: string }>({ mode: 'text', input: sample })
  const [result, setResult] = useState<Reply>()
  const [worker, setWorker] = useState<Worker>()
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const sequence = useRef(0)

  useEffect(() => {
    let live = true
    let instance: Worker | undefined
    const fail = () => { if (live) setFailed(true) }
    vocabularies[encoding]().then(({ default: ranks }) => {
      if (!live) return
      const w = new Worker(new URL('../engine/tokenizer.worker.ts', import.meta.url), { type: 'module' })
      instance = w
      w.onerror = fail
      w.onmessageerror = fail
      w.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (live && data.id === sequence.current) setResult(data)
      }
      w.postMessage({ ranks } satisfies Request)
      setWorker(w)
    }).catch(fail)
    return () => { live = false; instance?.terminate() }
  }, [encoding, retry])

  useEffect(() => {
    if (!worker) return
    const id = ++sequence.current
    const timer = window.setTimeout(() => worker.postMessage({ id, ...source } satisfies Request), 120)
    return () => window.clearTimeout(timer)
  }, [source, worker])

  function change(mode: Mode, input: string) {
    sequence.current++
    setResult(undefined)
    setSource({ mode, input })
  }

  function reload(next: Encoding) {
    sequence.current++
    setWorker(undefined)
    setFailed(false)
    setResult(undefined)
    if (next === encoding) setRetry(n => n + 1)
    else setEncoding(next)
  }

  const fromText = source.mode === 'text'
  const output = result && 'ids' in result ? result : undefined
  const error = result && 'error' in result ? result : undefined
  const target = fromText ? output?.ids.join(', ') : output?.text
  const busy = !failed && !result

  return (
    <Card className="token-lab">
      <div className="token-tools">
        <label>{t('tokens.encoding')}
          <select dir="ltr" value={encoding} onChange={event => reload(event.target.value as Encoding)}>
            {Object.keys(vocabularies).map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        {mode === 'lab' && <div className="token-total" role="status">
          {t('tokens.count')} {busy ? <LoadingSpinner size="sm" label={t('tokens.loading')} /> :
            <strong>{output?.ids.length ?? '—'}</strong>}
        </div>}
      </div>
      {failed && <div role="alert">{t('tokens.failed')} <Button variant="outline" onClick={() => reload(encoding)}>{t('tokens.retry')}</Button></div>}
      <Tabs value={mode} onValueChange={setMode} label={t('lab.tokenizer.name')} items={[
        { id: 'lab', label: t('lab.tokenizer.name'), content: (
          <div className="token-workbench">
            <p>{t(fromText ? 'tokens.encodeHelp' : 'tokens.decodeHelp')}</p>
            <div className="token-panes">
              <Textarea label={t(fromText ? 'tokens.text' : 'tokens.ids')} rows={8}
                dir={fromText ? 'auto' : 'ltr'} value={source.input} spellCheck={false}
                placeholder={t(fromText ? 'tokens.placeholder' : 'tokens.sequence')}
                error={error ? t(`tokens.${error.error}`, { id: error.detail ?? '' }) : undefined}
                onChange={event => change(source.mode, event.target.value)} />
              <Textarea readOnly label={t(fromText ? 'tokens.ids' : 'tokens.decoded')} rows={8}
                dir={fromText ? 'ltr' : 'auto'} value={target ?? ''} aria-busy={busy}
                onFocus={event => event.target.select()} />
            </div>
            {output?.map.characters === null && <p role="status">{t('tokens.partial')}</p>}
            <div className="token-tools">
              <Button onClick={() => change(fromText ? 'ids' : 'text', target ?? '')} disabled={busy && !!source.input}>
                <ArrowRightLeft size={17} />{t(fromText ? 'tokens.decode' : 'tokens.encode')}
              </Button>
              <Button variant="outline" onClick={() => change('text', sample)}>{t('tokens.example')}</Button>
              <Button variant="ghost" onClick={() => change(source.mode, '')}>
                <RotateCcw size={16} />{t('editor.reset')}
              </Button>
            </div>
            <ContextWindow used={failed ? undefined : output?.ids.length} />
            {output && <TokenView key={output.id} ids={output.ids} map={output.map} />}
            <small>{t('tokens.note')}</small>
            <CostCalculator tokens={failed ? undefined : output?.ids.length} />
          </div>
        ) },
        { id: 'practice', label: t('drills.title'), content: (
          <TokenExercises worker={failed ? undefined : worker} active={mode === 'practice'} />
        ) },
      ]} />
    </Card>
  )
}
