import {z} from 'zod'
import foundations from './foundations.json'
import {Blocks, Layers, MessageSquareText, SlidersHorizontal, Workflow} from 'lucide-react'
import curriculum from './curriculum.json'
import {courseSchema} from './lessonSchema'

export const labs =[
    {id: 'prompt', icon: MessageSquareText},
    {id: 'context', icon: Layers},
    {id: 'tokenizer', icon: Blocks},
    {id: 'temperature', icon: SlidersHorizontal},
    {id: 'agents', icon: Workflow},
] as const 

const result = z.array(courseSchema).refine(items=> {
    const all = items.flatMap(c => c.modules.flatMap(m => m.lessons))
    const checks = all.flatMap(l => l.challenges ?? [])
    return [items, all, checks].every(group => new Set(group.map(x => x.id)).size=== group.length)

},

'Course, lesson and challenge IDs must be unique across the catalog'

).safeParse([foundations, curriculum])

export const curriculumError = result.error

export const courses = (result.data ?? []).map(course => ({
    ...course, lessons: course.modules.flatMap(unit => unit.lessons),
}))

export const lessons = courses.flatMap(course => course.lessons)

export type LessonId = typeof lessons[number]['id']
export type Track = typeof courses[number]

export function progress(course: Track, completed: readonly string[]){
    const next=course.lessons.find(item => !completed.includes(item.id))
    const count = course.lessons.filter(item => completed.includes(item.id)).length
    return {next, count, remaining: course.lessons.length - count}
}

export function loadLesson(id: string | undefined, completed: readonly string[]){
    const course = courses.find(c=>c.lessons.some(l => l.id === id))
    if(!course) return 
    const index = course.lessons.findIndex(l => l.id === id)
    const lesson = course.lessons[index]
    const current = progress(course, completed).next
    const accessible = (item?: typeof lesson) =>
    item && (completed.includes(item.id) || current === item)?
    item : undefined
    return {
        lesson, course, current, locked: !accessible(lesson), position: index + 1,
        previous: accessible(course.lessons[index-1]),
        next: accessible(course.lessons[index+1])
    }
}