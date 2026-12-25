/** Return probabilities in input order. At zero, it use greedy selection instead of  softmax. */
export function softmax(logits: readonly number[], temperature = 1): number[] {
  if (!Number.isFinite(temperature) || temperature < 0) {
    throw new RangeError('Temperature must be finite and nonnegative.')
  }
  if (!logits.length || !logits.every(Number.isFinite)) {
    throw new RangeError('Expected at least one logit and only finite values.')
  }

  const peak = logits.reduce((a, b) => Math.max(a, b))
  if (temperature === 0) {
    // Resolve ties by vocabulary order so exactly one token wins.
    const winner = logits.indexOf(peak)
    return logits.map((_, index) => index === winner ? 1 : 0)
  }
  const weights = logits.map(z => {
    const delta = z - peak
    // Opposite signs at the limits of floating point can overflow subtraction.
    const scaled = Number.isFinite(delta) ? delta / temperature : z / temperature - peak / temperature
    return Math.exp(scaled)
  })
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  return weights.map(weight => weight / total)
}
