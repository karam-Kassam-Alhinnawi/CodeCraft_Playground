import {useCallback, useEffect, useRef, useState} from 'react'
import type {Edge} from '@xyflow/react'
import { recordWorkflow } from '@/db/achievementStore';
import {executeWorkflow, type AgentNode, type Memory, type Run} from '../engine/agentWorkflow'

const empty = (): Run => ({
    visits: {},
    path: [],
    steps: [],
    memory: {},
    outside: 0
});

export function useWorkflowRun() {
    const memory = useRef<Memory>({})
    const iterator = useRef<ReturnType<typeof executeWorkflow> | null>(null)
    const [report, setReport] = useState<Run>()
    const [status, setStatus] = useState<'idle' | 'running' | 'paused'>('idle')
    const busy = status !== 'idle'

     const advance = useCallback(() => {
        const active = iterator.current
        if(!active) return
        const frame = active.next()
        if(frame.done) {
            iterator.current = null
            if(!frame.value.error){ memory.current = frame.value.memory

                if(frame.value.output?.trim()) recordWorkflow()
            }
            setStatus('idle')
            setReport(frame.value)
            return
        }
        const {step, preview, edge} = frame.value
        setReport(previous => {
            const prior = previous ?? empty()
            return {
                ...prior, steps: [...prior.steps, step],
                visits: {...prior.visits, [step.id] : preview},
                path: edge ? [...prior.path, edge] : prior.path,
            }
        })

     }, [])

     useEffect(() => {
        if(status !== 'running') return
        const active = iterator.current
        const timer = window.setTimeout(() => {
            if(active === iterator.current) advance()
        }, 1100)
    return () => window.clearTimeout(timer)
     }, [status, report, advance])

     function start(nodes: AgentNode[], edges: Edge[], id: string, ar: boolean){
        if(iterator.current) return
        iterator.current = executeWorkflow(nodes, edges, id, memory.current, ar)
        setReport(undefined)
        setStatus('running')
        advance()
     }

     function clear(issue?: {error: string; problemNode?: string}){
        iterator.current = null
        setStatus('idle')
        setReport(issue ? {...empty(), ...issue} : undefined)
     }

     function reset() {
        clear()
        memory.current = {}
     }

     return {
        report, status, busy, start, advance, clear, reset,
        toggle: () => setStatus(value => value === 'running' ? 'paused' : value === 'paused' ? 'running' : 'idle'),
        forget: (id: string) => {delete memory.current[id]}
     }
}