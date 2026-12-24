import {createTokenizer, parseIds} from './tokenizer'
import type {TiktokenBPE} from 'js-tiktoken/lite'

export type Request = {ranks: TiktokenBPE} | {id: number;
    mode: 'text' | 'ids'; input:string
}

export type Reply = 
| {id: number; text: string; ids: number[]}
| {id: number; error: 'invalid' | 'unknown' | 'failed'; detail?:string}

let codec: ReturnType<typeof createTokenizer> | undefined
const send = (message: Reply) => self.postMessage(message)

self.onmessage = ({data}: MessageEvent<Request>) => {
    if('ranks' in data) {
        codec = createTokenizer(data.ranks)
        return
    }
    const {id, mode, input} = data
    if(!codec) return send ({id, error: 'failed'})
    try {
        if(mode === 'text') send({
            id, text: input, ids: codec.encode(input)
        })
    else{
        const ids= parseIds(input)
        send({id, text:codec.decode(ids), ids})
    }
    } catch (error) {
        if(error instanceof SyntaxError) send({id, error: 'invalid'})
        else if(error instanceof RangeError && /^\d+$/.test(error.message)){
          send({id, error: 'unknown', detail: error.message})
        } else send ({id, error: 'failed'})
    }
}