import {softmax} from './softmax'

export function sampleTokens(
    logits: readonly number[],
    temperature: number, 
    size: number,
    random = Math.random,
) {
    if(!Number.isInteger(size) || size <1 || size> 10000){
        throw new RangeError('Choose between 1 and 10,000 draws.')
    } 
    const probabilities = softmax(logits, temperature)
    const counts = probabilities.map(() => 0)
    const preview: number[] = []
    let sum = 0
    const cumulative = probabilities.map(p => (sum += p))
    for (let draw = 0; draw < size; draw++){
        const u = temperature === 0 ? 0 : random()
        if(!(u >= 0 && u < 1)) throw new RangeError('Expected a random value in [0,1].')
        let index = cumulative.findIndex(end => u * sum < end)
        if(index < 0) index = cumulative.indexOf(sum)
        counts[index]++
        if(draw < 8) preview.push(index)
    }
    return {temperature, size, probabilities, counts, preview}
}