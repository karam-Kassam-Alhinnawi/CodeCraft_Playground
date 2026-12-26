export interface Course {
    id: string
    titleKey: string
    introKey: string
    level: 'beginner' | 'intermediate' | 'advanced'
    modules:readonly Module[]
}

export interface Module {
    id: string
    titleKey: string
    descriptionKey?: string
    lessons: readonly Lesson[]
}

export interface Lesson {
    id: string
    topic: string
    contentKey?: string
    durationMinutes?: number
    challenges?: readonly Challenge[]
}

export interface Challenge {
    id: string
    instructionsKey: string
    hints?: readonly Hint[]
    activity: 
    | {
        kind: 'quiz'
        questions: readonly [Question, ...Question[]]
        passPercent: number
    }
    | {
        kind: 'lab'
        labId: 'prompt' | 'context' | 'tokenizer' | 'temperature' | 'agents'
        starterTextKey?: string
        criteriaKeys: readonly [string, ...string[]]
    }
}

export interface Question {
    id: string
    promptKey: string
    hints?: readonly Hint[]
    explanationKey?: string
    response:
    | {
        kind: 'single-choice'
        choices: readonly [Answer, Answer, ...Answer[]]
        correctAnswerId: Answer['id']
    } 
    | {
        kind: 'multiple-choice',
        choices: readonly[Answer, Answer, ...Answer[]]
        correctAnswerIds: readonly [Answer['id'], ...Answer['id'][]]
    }
    | {
        kind: 'ordering'
        items: readonly [Answer, Answer, ...Answer[]]
        correctOrder: readonly [string, string, ...string[]]
    }
    | {
        kind: 'structured-text'
        fields: readonly [TextField, ...TextField[]]
    }
    | {
        kind: 'free-text'
        sampleAnswerKey: string
    }
}

export interface TextField {
    id: string
    labelKey: string
    accepted: readonly [string, ...string[]]
}

export interface Answer {
    id: string
    textKey: string
    feedbackKey?: string
}

export interface Hint {
    id: string
    textKey: string
    afterAttempts?: number
}

export interface UserProgress {
    userId?: string
    completedLessonIds: readonly Lesson['id'][]
    lastLessonId?: Lesson['id']
    challenges: Partial<Record<Challenge['id'], {
        attempts: number
        bestScorePercent?: number
        completedAt?: string
        usedHintIds: readonly Hint['id'][]
    }>>
    unlockedAt: Partial <Record<Achievement['id'], string>>
}

export interface Achievement {
    id: string
    titleKey: string
    descriptionKey?: string
    icon?: string
    requirement:
    | {kind: 'lessons-completed'; target: number}
    | {kind: 'challenges-completed'; target: number}
    | {kind: 'course-completed'; courseId: Course['id']}
}