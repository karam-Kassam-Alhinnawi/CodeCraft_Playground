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
        question: readonly [Question, ...Question[]]
        passPercent: number
    }
    | {
        kind: 'lab'
        labId: 'prompt' | 'context' | 'tokenizer' | 'temprature' | 'agents'
        starterTextKey?: string
        critriaKeys: readonly [string, ...string[]]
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
        bestScorePrecent?: number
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