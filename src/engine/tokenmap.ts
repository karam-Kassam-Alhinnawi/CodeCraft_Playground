import type {TiktokenBPE} from 'js-tiktoken/lite'

export type Piece = {start: number; end: number; hex: string; fragment: string; shared:boolean}

export type Run = {text: string; first: number; last: number}

export type TokenMap = {pieces: Piece[]; runs: Run[]; characters: number | null; graphemes: boolean}

export function makeInspector(ranks: TiktokenBPE){
    const ranksById: string[] = []
    for(const row of ranks.bpe_ranks.split('\n')){
        if(!row) continue 
        const [,offset, ...items] = row.split(' ')
        items.forEach((value, i) => {ranksById[Number(offset) + i] = value})
    }
    const encoder = new TextEncoder()
    const special = new Map(Object.entries(ranks.special_tokens).map(([text, id]) => [id, encoder.encode(text)]))
    const segmenter = typeof Intl.Segmenter === 'function' ?
    new Intl.Segmenter(undefined, {granularity: 'grapheme'}) : null
    const strict = new TextDecoder('utf-8', {fatal: true, ignoreBOM:true})
    
    return (ids: number[]): TokenMap => {
        const cache = new Map<number, Uint8Array>()
        let size = 0
        const chunks = ids.map(id => {
            let bytes = cache.get(id) ?? special.get(id)
            if(!bytes) {
                const value = ranksById[id]
                if(!value) throw new RangeError(String(id))
                bytes = Uint8Array.from(atob(value), c => c.charCodeAt(0))
                cache.set(id, bytes)
            }
            size += bytes.length 
            return bytes
        })
        const data = new Uint8Array(size)
        let offset = 0
        const pieces: Piece[] = chunks.map(bytes => {
            const start = offset
            data.set(bytes, start)
            offset += bytes.length
            const hex = Array.from(bytes, n => n.toString(16).padStart(2,'0')).join(' ').toUpperCase()
            return {start, end: offset, hex, fragment: "", shared: false}
        })
        const runs: Run[] = []
        const graphemes = !!segmenter 
        let text: string 
        try {
            text = strict.decode(data)
        } catch {
            return {pieces, runs, characters: null, graphemes}
        }

        let characters = 0
        let pos = 0
        let first = 0
        for(const item of segmenter ? segmenter.segment(text):text)
        {
            const char = typeof item === 'string' ? item : item.segment
            characters++
            while(pieces[first].end <= pos) first++
            pos += encoder.encode(char).length
            let last = first
            while (pieces[last].end < pos) last++
            for (let i = first; i <= last; i++){
                pieces[i].fragment += char
                if(first !== last) pieces[i].shared = true
            }
            const prev = runs.at(-1)
            if(prev && prev.first === first && prev.last === last) prev.text += char
            else runs.push({text: char, first, last})
        }
        return {pieces, runs, characters, graphemes}
    }
}