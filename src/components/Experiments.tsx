import {useEffect, useState, type ReactNode} from 'react'
import {Link, useSearchParams} from 'react-router-dom'
import {useTranslation} from 'react-i18next'
import type {Table} from 'dexie'
import { Bookmark, Check} from 'lucide-react'
import type {SavedPrompt, SavedWorkflow} from '../db/database'
import { databaseAvailable } from '@/db/storage'
import {loadExperiment, saveExperiment, type Experiment} from '../db/experiments'
import { Button, Input, Modal } from './ui'

type Item = SavedPrompt | SavedWorkflow

export function OpenExperiment<T extends Item>({table, children}: {
    table: Table<T, number>
    children: (item?: T) => ReactNode
}) {
    const [params] = useSearchParams()
    const key = params.get('saved')
    return key ===null ? children() : (
        <Load key={key} table={table} id={key}>{children}</Load>
    )
}

function Load<T extends Item>({table, id, children}: {
    table: Table<T, number>
    id: string
    children: (item: T) => ReactNode
}) {
    const {t} = useTranslation()
    const [result, setResult] = useState<T | null>()
    useEffect(() => {
        let active = true
        void loadExperiment(table, id).catch(() => null).then(row =>
        {if (active) setResult(row)}
        )
        return () => {active = false}
    }, [table, id])
    if(result === undefined) return <p role="status">{t('desk.busy')}</p>
    if(!result) return <div role="alert">
        <p>{t('desk.missing')}</p>
        <Link to="/dashboard" className="text-link">{t('shell.return')}</Link>
    </div>
    return children(result)
}

export function SaveExperiment({item, initial, disabled} : {
    item: Experiment
    initial?: Item
    disabled:boolean
}) {
    const {t} = useTranslation()
    const[, setParams] = useSearchParams()
    const [snapshot, setSnapshot] = useState(initial)
    const original = item.kind === 'agents' && snapshot && 'nodes' in snapshot && (snapshot.activity ?? 'study') !== item.content.activity ? undefined : snapshot
    const [title, setTitle] = useState('')
    const [open, setOpen] = useState(false)
    const [busy, setBusy] = useState(false)
    const [failed, setFailed] = useState(false)
    const [saved, setSaved] = useState(false)

    useEffect(() => {
        if(!saved) return
        const timer = window.setTimeout(() => setSaved(false), 2500)
        return () => window.clearTimeout(timer)
    }, [saved])
    if(!databaseAvailable()) return <p role="status">{t('desk.offline')}</p>

    async function submit(copy: boolean) {
        if(busy || !title.trim()) return
        setBusy(true)
        try {
            const row = await saveExperiment(item, title, copy ? undefined : original)
            setSnapshot(row)
            setSaved(true)
            setOpen(false)
            if(row.id !== original?.id) setParams(previous => {
                const params = new URLSearchParams(previous)
                params.set('saved', String(row.id))
                return params
            }, {replace: true})
        } catch {setFailed(true)}
    finally {setBusy(false)}
    }

    return (
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
            <Button variant="outline" size="sm" disabled={disabled} data-save={item.kind}
            onClick={() => {
                setTitle(original?.title ?? "")
                setFailed(false)
                setSaved(false)
                setOpen(true)
            }}>
                <Bookmark size={16} aria-hidden="true" />
                {t(original ? 'desk.update' : 'desk.save')}
            </Button>
            {original && <Link className="text-link min-w-0" to="/dashboard" title={t('shell.return')}>
                 {saved && <Check size={16} aria-label={t('desk.saved')}/>}
                 <bdi className="truncate max-w-48">
                    {original.title}
                 </bdi>
            </Link>}
            {open && <Modal open onClose={() => {if(!busy) setOpen(false)}}
            title={t(original ? 'desk.update' : 'desk.save')} closeLabel={t('close')}>
               <form className="grid gap-4" onSubmit={event => {event.preventDefault(); void submit(false)}}>
                  <Input autoFocus required maxLength={70} dir="auto" label={t('desk.title')}
                  description={t('desk.storage')} value={title} onChange={event => setTitle(event.target.value) }/>
                   {failed && <p className="text-error" role="alert">{t('desk.failed')}</p>}
                   <div className="flex flex-wrap gap-2">
                      <Button type="submit" disabled={!title.trim()} loading={busy}>
                        {t(original ? 'desk.update' : 'desk.save')}
                      </Button>
                      {original && <Button variant="outline" disabled={!title.trim() || busy}
                      onClick={() => void submit(true)}>{t('desk.copy')}</Button>}
                   </div>
                   </form>
            </Modal>}
        </div>
    )
}