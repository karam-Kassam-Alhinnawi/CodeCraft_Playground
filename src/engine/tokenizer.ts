import {Tiktoken, type TiktokenBPE} from 'js-tiktoken/lite'

export const vocabularies = {
    o200k_base: () => import('js-tiktoken/ranks/o200k_base'),
    cl100k_base: () => import('js-tiktoken/ranks/cl100k_base'),
    p50k_base: () => import('js-tiktoken/ranks/p50k_base')
}

export type Encoding = keyof typeof vocabularies

export function parseIds(input: string): number[]{
    const clean = input.trim().replace(/[٠-٩۰-۹]/g,d=>
        String(d.charCodeAt(0) & 15) )
        .replace(/،/g, ',')
        const body = clean.startsWith('[') && clean.endsWith(']') ? 
        clean.slice(1,-1).trim() : clean
        if(!body) return []
        return body.split(/\s*,\s*|\s+/).map(item => {
            if(!/^\d+$/.test(item) || !
           Number.isSafeInteger(Number(item))) throw new
           SyntaxError(item)
           return Number(item)
        })
}

export function createTokenizer(ranks: TiktokenBPE){
    const codec = new Tiktoken(ranks)
    const encode = (text: string) => codec.encode(text, [], [])
    const prefix = encode('!')[0]
    function decode(ids: readonly number[]){
        for (const id of new Set(ids)) {
            if(!Number.isSafeInteger(id) || id < 0 || codec.decode([prefix, id]) === '!'){
                throw new RangeError(String(id))
            }
        }

        return codec.decode([prefix, ...ids]).slice(1)
    }
    return {encode, count: (text: string) => encode(text).length, decode}
}

export async function loadTokenizer(encoding: Encoding = 'o200k_base'){
    return createTokenizer((await vocabularies[encoding]()).default)
}