import {useEffect, useState} from 'react'
import {vocabularies, type Encoding} from '../engine/tokenizer'
import type {Request} from '../engine/tokenizer.worker'

type Result ={worker: Worker; key: string; counts: number[]}

export function useContextTokens(encoding: Encoding, cards: string[], context: string){
    const [worker, setWorker] = useState<Worker>()
    const [failed, setFailed] = useState(false)
    const [attempt, setAttemp] = useState(0)
    const [result, setResult] = useState<Result>()
    const key = JSON.stringify([context, ...cards])

    useEffect(() => {
        let active = true
        let instance: Worker | undefined
        const fail = () => {if(active) setFailed(true)}
        vocabularies[encoding]().then(({default: ranks}) => {
            if(!active) return
            instance = new Worker(new URL('../engine/tokenizer.worker.ts', import.meta.url), {type: 'module'})
            instance.onerror = fail
            instance.onmessageerror = fail
            instance.postMessage({ranks} satisfies Request)
            setWorker(instance)
        }).catch(fail)
        return () => {active = false; instance?.terminate()}
    }, [encoding, attempt])

   useEffect(() => {
    if(!worker) return
    const {port1, port2} = new MessageChannel()
    let active = true
    const fail = () => {if(active) setFailed(true)}
    port1.onmessageerror = fail
    port1.onmessage = ({data}: MessageEvent<number[] | null >) => {
        if(!active) return
        if(!data) return fail()
        setResult({worker, key, counts: data})
    }
    worker.postMessage({texts: JSON.parse(key), port: port2} satisfies Request, [port2])
    return () => {active = false; port1.close()}
   }, [worker, key])

   const counts = !failed && result && result.worker === worker && result.key === key  ? result.counts : undefined
   return {
    used: context ? counts?.[0] : 0,
    individual: counts?.slice(1),
    failed,
    reload() {
        setWorker(undefined)
        setFailed(false)
        setAttemp(n => n + 1)
    }
   }
}