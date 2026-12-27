import { practicalIds, tasks, isPractical } from './practical'
// Each exercise owns its requirements. Never combine these into a quality rating.
export const exercises = ['airport', 'quiz', ...practicalIds] as const
export type Exercise = typeof exercises[number]

const originalRules = {
  airport: {
    audience: /a\s*2(?:\s+level)?|level\s+a2/u,
    context: /airports?|(?:ب|ل|بال|ال|لل)?مطار/u,
    format: /(?:a |as a |in a )?table|tabular(?: format)?|(?:و)?(?:ب|ال|بال)?جدول/u,
    count: /(?:5|five)\s+(?:short\s+)?(?:english\s+)?(?:airport\s+)?(?:sentences|phrases)|(?:5|خمس|خمسة)\s+(?:جمل|عبارات)/u,
    limit: /(?:at most|up to|no more than|maximum of|max|limit(?:ed)? to)\s+(?:8|eight)\s+words|(?:8|eight)\s+words\s+(?:or (?:fewer|less)|max(?:imum)?|at most)|(?:لا (?:تتجاوز|تزيد عن|تتعدي)|و?بحد اقصي|حد اقصي|ما تتجاوز)\s+(?:8|ثماني|ثمان|ثمانية)\s+كلمات|(?:8|ثماني|ثمان|ثمانية)\s+كلمات\s+(?:او اقل|و?بحد اقصي|كحد اقصي|علي الاكثر)/u,
  },
  quiz: {
    audience: /beginners?|first year (?:students?|learners?)|(?:ل|ال|لل)?مبتد(?:ئ|ي)(?:ين|ون)?|(?:ل)?طلاب (?:ال)?سنة (?:ال)?اولي/u,
    context: /(?:supply and demand|demand and supply)|(?:ال)?عرض و\s?(?:ال)?طلب|(?:ال)?طلب و\s?(?:ال)?عرض/u,
    format: /numbered (?:list|questions|items)|number (?:the |each )?questions?|(?:ب|بال|ال)?(?:قايمة|لايحة|اسيلة) مرقمة|رقم (?:ال)?اسيلة/u,
    count: /(?:3|three)\s+(?:(?:short|practice|quiz|calculation|numbered)\s+)?questions|(?:3|ثلاث|ثلاثة)\s+اسيلة/u,
  },
} as const

function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase()
    .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
    .replace(/(?:\u0640|[\u064b-\u065f]|\u0670)/gu, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ئ/g, 'ي')
    .replace(/[-–—:/]/gu, ' ').replace(/\s+/gu, ' ').trim()
}

// Ignore template slots and the builder's example section in either editing mode.
function clauses(prompt: string) {
  let example = false
  const lines: string[] = []
  for (const raw of prompt.split(/\r?\n/)) {
    const line = raw.trim()
    const heading = /^(role|task|context|constraints|examples?|output format|الدور|المهمة|السياق|القيود|الأمثلة|صيغة المخرجات)\s*[:：]/iu.exec(line)
    if (heading) example = /^(examples?|الأمثلة)$/iu.test(heading[1])
    if (example) continue
    const body = line.slice(heading?.[0].length ?? 0).replace(/\[[^\]]*\]/g, ' • ')
    for (const part of body.split(/[.;!?،؛؟,•]+/u)) {
      if (part.trim()) lines.push(part.trim())
    }
  }
  return lines
}

const negative = /(?:^| )(?:not|never|avoid|without|instead of|don['’]t|do not|no|لا|بدون|تجنب|غير|ليس|مو|ما بدي)(?: (?:for|in|use|write|give|include|make|a|an|the|تستخدم|تكتب|تطلب|تعمل|تضع|بشكل|صيغة|من)){0,4} $/u

function matcher(pattern: RegExp) {
  return new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${pattern.source})(?![\p{L}\p{N}])`, 'gu')
}

export function analyzePrompt(exercise: Exercise, prompt: string) {
  const sources = clauses(prompt).map(original => ({ original, normalized: normalize(original) }))
  const rules: Record<string, RegExp | { pattern: RegExp }> = isPractical(exercise)
    ? tasks[exercise].rules : originalRules[exercise]
  return Object.entries(rules).map(([id, rule]) => {
    const pattern = rule instanceof RegExp ? rule : rule.pattern
    const regex = matcher(pattern)
    const evidence = sources.find(({ normalized }) => {
      for (const match of normalized.matchAll(regex)) {
        const before = normalized.slice(Math.max(0, (match.index ?? 0) - 100), match.index)
        if (!negative.test(before)) return true
      }
      return false
    })
    return { id, evidence: evidence?.original }
  })
}
