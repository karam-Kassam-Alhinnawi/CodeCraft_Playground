import {describe, expect, it} from 'vitest'
import {courses, curriculumError, labs, lessons,lessonLab, loadLesson, progress} from './catalog'
import { calculateXP, previousCourseCredits } from '@/engine/xp'
import {grade} from '../engine/verification'
import ar from '../i18n/locales/ar.json'
import en from '../i18n/locales/en.json'

describe('CodeCraft curriculum', () => {
    it('loads four five-lesson courses and links each lesson to one supported lab', () => {
        expect(curriculumError).toBeUndefined()
        expect(courses.map(c => c.lessons.length)).toEqual([5,5,5,5])
        expect(new Set(lessons.map(l => lessonLab(l) ?.id))).toEqual(new Set(labs.map(l => l.id)))
        for (const lesson of lessons) {
            expect(lesson.challenges?.map(c => c.activity.kind)).toEqual(['quiz', 'lab'])
            expect(lessonLab(lesson)?.to).toMatch(new RegExp('^/labs/[a-z]+[?]lesson=' + lesson.id + '$'))
            for(const copy of Object.values(lesson.content))
            expect(copy.markdown.length).toBeGreaterThan(300)
        }
    })

    it('resolves every course, quiz, hint and lab key in Arabic and English', () => {
        function inspect(item: unknown){
            if(!item || typeof item !== 'object') return
            for(const [name, value] of Object.entries(item)){
                if(name.endsWith('Key') || name.endsWith('Keys')){
                    for (const path of Array.isArray(value) ? value : [value]){
                        for (const locale of [ar, en]){
                            const result = String(path).split('.').reduce<unknown>((obj, part) => (obj as Record<string, unknown>)?.[part], locale)
                           expect(result, String(path)).toMatch(/\S/
                        )
                        }
                    }
                } else inspect(value)
            }
        }
        inspect(courses)
    })

    it('unlocks lessons in order, preserves review links and allows all course entry points', () => {
        for(const course of courses) {
            const completed: string[] = []
            for (const[index, lesson] of course.lessons.entries()){
                expect(loadLesson(lesson.id, completed)?.locked).toBe(false)
                expect(progress(course, completed).next?.id).toBe(lesson.id)
                const next = course.lessons[index + 1]
                if(next) expect(loadLesson(next.id, completed)?.locked).toBe(true)
                completed.push(lesson.id)
                expect(loadLesson(lesson.id, completed)?.next?.id).toBe(next?.id)
            }
            expect(progress(course, completed).remaining).toBe(0)
        }
    })

    it('grades all quizzes, accepts Arabic numerals and awards each successful challenge once', () => {
        const attempts = new Map()
        for (const lesson of lessons) {
            const quiz = lesson.challenges?.[0]
            if(!quiz || quiz.activity.kind !== 'quiz') throw new Error(lesson.id)
            for(const q of quiz.activity.questions){
             const r = q.response
             const correct = r.kind === 'single-choice' ? [r.correctAnswerId] :
             r.kind==='multiple-choice' ? r.correctAnswerIds :
             r.kind === 'ordering' ? r.correctOrder : 
             r.kind === 'structured-text' ? r.fields.map(f => f.accepted[0].replace(/[0-9]/g, n => '٠١٢٣٤٥٦٧٨٩'[+n])) : []
             expect(grade(r, correct), lesson.id).toBe(true)
             expect(grade(r, []), lesson.id).toBe(false)
            }
            attempts.set(quiz.id, {attempts: 2, failures: 0, completedAt: '2026-12-28T00:00:00Z' })
        }
        const result = calculateXP(courses, lessons.map(l => l.id), attempts)
        expect(result.count).toEqual({lesson: 20, challenge: 20, firstAttempt: 20, module: 4, course: 4})
        expect(result.total).toBe(2800)
    })

    it('retains existing course rewards across the expansion without awarding them twice', () => {
        const before = ['what-is-ai', 'how-models-write', 'give-ai-context', 'check-ai-answers', 'build-study-cards', 'define-the-task', 'add-context', 'choose-the-format']
        const credits = previousCourseCredits(before)
        expect(credits).toHaveLength(2)
        expect(previousCourseCredits(['what-is-ai'])).toEqual([])
        expect(calculateXP(courses, before, new Map(), credits).total).toBe(960)
        expect(calculateXP(courses, before, new Map()).total).toBe(160)
        const all = lessons.map(l => l.id)
        expect(calculateXP(courses, all, new Map(), credits)).toEqual(calculateXP(courses,all, new Map()))
    })
})