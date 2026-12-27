import { makeInspector, type TokenMap } from './tokenmap'
import { createTokenizer, parseIds } from './tokenizer'
import type { TiktokenBPE } from 'js-tiktoken/lite'

export type Request = { texts: string[]; port: MessagePort } | { ranks: TiktokenBPE } | { id: number; mode: 'text' | 'ids'; input: string }
export type Reply =
  | { id: number; text: string; ids: number[]; map: TokenMap }
  | { id: number; error: 'invalid' | 'unknown' | 'failed'; detail?: string }

let inspect: ReturnType<typeof makeInspector> | undefined
let codec: ReturnType<typeof createTokenizer> | undefined
const send = (message: Reply) => self.postMessage(message)

self.onmessage = ({ data }: MessageEvent<Request>) => {
  if ('ranks' in data) {
    inspect = makeInspector(data.ranks)
    codec = createTokenizer(data.ranks)
    return
  }
  if ('port' in data) {
    try {
      const current = codec
      data.port.postMessage(current ? data.texts.map(text => current.count(text)) : null)
    } catch {
      data.port.postMessage(null)
    } finally {
      data.port.close()
    }
    return
  }
  const { id, mode, input } = data
  if (!codec || !inspect) return send({ id, error: 'failed' })
  try {
    const ids = mode === 'text' ? codec.encode(input) : parseIds(input)
    const text = mode === 'text' ? input : codec.decode(ids)
    send({ id, text, ids, map: inspect(ids) })
  } catch (error) {
    if (error instanceof SyntaxError) send({ id, error: 'invalid' })
    else if (error instanceof RangeError && /^\d+$/.test(error.message)) {
      send({ id, error: 'unknown', detail: error.message })
    } else send({ id, error: 'failed' })
  }
}
