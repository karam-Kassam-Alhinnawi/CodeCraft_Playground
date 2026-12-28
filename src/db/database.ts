import Dexie, {type Table} from 'dexie'
import {z} from 'zod'
import type {Edge, Viewport} from '@xyflow/react'
import type {Draft} from '../components/PromptBuilder'
import type {AgentNode} from '../engine/agentWorkflow'
import type {Achievement, Challenge, Course, Lesson, UserProgress} from '../types/learning'
import type {Activity} from '../engine/automationChallenge'
import type {Exercise} from '../engine/promptAnalysis'


export const localUserId = 'local'
export interface UserProfile {
    id: string
    displayName?: string
    legacyCourseCredits?: string[]
    createdAt: string
    studyDays?: number[]
}

export interface Settings {
    userId: string
    language: 'ar' | 'en'
    theme: 'light' | 'dark' | 'system'
}

export interface CourseProgress {
    userId: string
    courseId: Course['id']
    completedLessonIds: string[]
    totalLessons: number
    status: 'in-progress' | 'completed'
    updatedAt: string
}

export const answerSchema = z.object({
    questionId: z.string(),
    kind: z.string(),
    values: z.array(z.string()),
    fieldIds: z.array(z.string()).optional(),
})

export type SavedAnswer = z.infer<typeof answerSchema>
export const draftSchema = z.object({
    answers: z.array(answerSchema),
    checked: z.boolean(),
    savedAt: z.iso.datetime(),
})

export type QuizDraft = z.infer<typeof draftSchema>

export interface LessonProgress {
    userId: string
    courseId: Course['id']
    lessonId: Lesson['id']
    status: 'in-progress' | 'completed'
    lastVisitedAt?: string
    drafts?: Record<string, QuizDraft>
    completedAt?: string
}


export const progressSchema = z.object({
    attempts: z.number().int().nonnegative(),
    failures: z.number().int().nonnegative(),
    firstAttemptPassed: z.boolean().optional(),
    bestScorePercent: z.number().min(0).max(100),
    usedHintIds: z.array(z.string()),
    completedAt: z.iso.datetime().optional(),
}) satisfies z.ZodType<NonNullable<UserProgress['challenges'][string]>>

export type ChallengeProgress = z.infer<typeof progressSchema>

export interface ChallengeAttempt {
    userId: string
    challengeId: Challenge['id']
    attemptNumber: number
    progress: ChallengeProgress
    submission?: {
        score: number;
        threshold: number;
        submittedAt: string;
        answers?: SavedAnswer[]
    }

}

interface SavedItem{
    id?: number
    userId: string
    title: string
    createdAt: string
    updatedAt: string
}

export interface SavedPrompt extends SavedItem {
    text: string
    draft?: Draft
    mode?: 'builder' | 'editor'
    exercise?: Exercise | ''
}
export interface SavedWorkflow extends SavedItem {
    nodes: AgentNode[]
    edges: Edge[]
    viewport?: Viewport
    activity?: Activity
}

export interface UnlockedAchievement {
    userId: string
    achievementId: Achievement['id']
    unlockedAt: string
}

type UserItemKey = [string, string]
export const db = new Dexie('CodeCraftPlayground') as Dexie & {
    userProfile: Table<UserProfile, string>
    courseProgress: Table<CourseProgress, UserItemKey>
    lessonProgress: Table<LessonProgress, UserItemKey>
    challengeAttempts: Table <ChallengeAttempt, [string, string, number]>
    savedPrompts: Table<SavedPrompt, number>
    savedWorkflows: Table<SavedWorkflow, number>
    achievements: Table<UnlockedAchievement, UserItemKey>
    settings: Table<Settings, string>
}

db.version(1).stores({
    userProfile: 'id',
    courseProgress: '[userId+courseId], userId, [userId+status]',
    lessonProgress: '[userId+lessonId], userId, [userId+courseId], [userId+status]',
    challengeAttempts: '[userId+challengeId+attemptNumber], userId, [userId+challengeId]',
    savedPrompts: '++id, userId, [userId+updatedAt]',
    savedWorkflows: '++id, userId, [userId+updatedAt]',
    achievements: '[userId+achievementId], userId, [userId+unlockedAt]',
    settings: 'userId'
})