import { z } from 'zod'
import type { Course, Lesson } from '../types/learning'

const text = z.string().trim().min(1)
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Expected a lowercase URL slug')

function uniqueIds(items: readonly { id: string }[]) {
  return new Set(items.map((item) => item.id)).size === items.length
}

const hint = z.strictObject({
  id: text,
  textKey: text,
  afterAttempts: z.number().int().nonnegative().optional(),
})
const hints = z.array(hint).refine(uniqueIds, 'Duplicate hint ID').optional()
const answer = z.strictObject({ id: text, textKey: text, feedbackKey: text.optional() })
const choices = z.tuple([answer, answer], answer).refine(uniqueIds, 'Duplicate answer ID')

const field = z.strictObject({
  id: slug,
  labelKey: text,
  accepted: z.tuple([text], text),
})

const response = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('single-choice'), choices, correctAnswerId: text }),
  z.strictObject({
    kind: z.literal('multiple-choice'),
    choices,
    correctAnswerIds: z.tuple([text], text),
  }),
  z.strictObject({
    kind: z.literal('ordering'),
    items: choices,
    correctOrder: z.tuple([text, text], text),
  }),
  z.strictObject({
    kind: z.literal('structured-text'),
    fields: z.tuple([field], field).refine(uniqueIds, 'Duplicate field ID'),
  }),
  z.strictObject({ kind: z.literal('free-text'), sampleAnswerKey: text }),
]).refine((value) => {
  if (value.kind === 'free-text' || value.kind === 'structured-text') return true
  if (value.kind === 'ordering') {
    const ids = new Set(value.correctOrder)
    return ids.size === value.items.length && ids.size === value.correctOrder.length &&
      value.items.every(item => ids.has(item.id))
  }
  const ids = value.kind === 'single-choice' ? [value.correctAnswerId] : value.correctAnswerIds
  const validIds = new Set(value.choices.map((choice) => choice.id))
  return new Set(ids).size === ids.length && ids.every((id) => validIds.has(id))
}, 'Correct answers must reference distinct choices on this question')

const question = z.strictObject({
  id: text,
  promptKey: text,
  hints,
  explanationKey: text.optional(),
  response,
})

const challenge = z.strictObject({
  id: text,
  instructionsKey: text,
  hints,
  activity: z.discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('quiz'),
      questions: z.tuple([question], question).refine(uniqueIds, 'Duplicate question ID'),
      passPercent: z.number().min(0).max(100),
    }),
    z.strictObject({
      kind: z.literal('lab'),
      labId: z.enum(['prompt', 'context', 'tokenizer', 'temperature', 'agents']),
      starterTextKey: text.optional(),
      criteriaKeys: z.tuple([text], text),
    }),
  ]),
})

const translation = z.strictObject({ title: text, markdown: text })
export const lessonSchema = z.strictObject({
  id: slug,
  topic: text,
  contentKey: text.optional(),
  durationMinutes: z.number().int().positive().optional(),
  challenges: z.array(challenge).optional(),
  content: z.strictObject({ ar: translation, en: translation }),
}) satisfies z.ZodType<Lesson>

const moduleSchema = z.strictObject({
  id: slug,
  titleKey: text,
  descriptionKey: text.optional(),
  lessons: z.array(lessonSchema).min(1),
})

export const courseSchema = z.strictObject({
  id: slug,
  titleKey: text,
  introKey: text,
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  modules: z.array(moduleSchema).min(1).refine(uniqueIds, 'Duplicate module ID'),
}).superRefine((course, context) => {
  const lessonIds = new Set<string>()
  const challengeIds = new Set<string>()
  course.modules.forEach((unit, moduleIndex) => {
    unit.lessons.forEach((lesson, lessonIndex) => {
      const path = ['modules', moduleIndex, 'lessons', lessonIndex]
      if (lessonIds.has(lesson.id)) {
        context.addIssue({ code: 'custom', path: [...path, 'id'], message: 'Duplicate lesson ID' })
      }
      lessonIds.add(lesson.id)
      lesson.challenges?.forEach((item, index) => {
        if (challengeIds.has(item.id)) {
          context.addIssue({
            code: 'custom',
            path: [...path, 'challenges', index, 'id'],
            message: 'Duplicate challenge ID',
          })
        }
        challengeIds.add(item.id)
      })
    })
  })
}) satisfies z.ZodType<Course>
