import { useState } from "react";
import {Button, Card} from './ui'
import {useTranslation} from 'react-i18next'
import {readProgress, recordAttempt} from '../engine/verification'

const text = (en: string, ar: string) => ({en, ar})
const steps = [
    {
        title: text('Token probabilities', 'احتمالات التوكنات'),
        question: text('Coffee has a 47% change. In 100 draws, must it appear exactly 47 times?',      'إذا احتمال القهوة ٤٧٪، لازم تطلع بالضبط ٤٧ مرة من ١٠٠ سحبة؟'),
        answer: false,
        why: text('47% describes the change on each draw. You expect about 47 coffess in 100 draws, but the count can vary. Try two batches of 100 at T = 1', 
 'النسبة بتحكي عن فرصة القهوة بكل سحبة. منتوقّع حوالي ٤٧ مرة من ١٠٠، والعدد ممكن يختلف. جرّب تجربتين من ١٠٠ سحبة عند حرارة ١.'),
    },
    {
        title: text('Randomness', 'العشوائية'),
        question: text('At T = 1, can tea appear three times in a row even though coffee is more likely?',
              'عند حرارة ١، ممكن يطلع الشاي ثلاث مرات ورا بعض حتى لو القهوة احتمالها أعلى؟'
        ),
        answer: true,
        why: text('Each draws starts fresh. Tea still has a chance after two teas. Random draws can form streaks, and coffee is never "due".',
             'كل سحبة مستقلة. بعد ما يطلع الشاي مرتين بيضل عنده نفس الفرصة. العشوائية بتسمح بالتكرار، وما في دور محجوز للقهوة.'),
    },
    {
        title: text('Predictability', 'إمكانية التوقّع'),
        question: text('Will T = 0 and T = 0.1 always give identical results in this lab?', 'هل الحرارة صفر و٠٫١ بيعطوا دائماً نفس النتيجة بهالمختبر؟'),
        answer: false,
        why: text('At zero teh lab picks the highest score every time. At 0.1 coffee wins about 99.75% of draws in the long run. Another drink is still possible.',
            'عند الصفر منختار أعلى درجة كل مرة. عند ٠٫١ احتمال القهوة حوالي ٩٩٫٧٥٪، يعني لسه ممكن يطلع مشروب تاني.'),
    },
    {
        title: text('Creativity', 'الإبداع'),
        question: text('Could a higher temperature help you explore more varied openings for a story?',      'إذا بدك أفكار مختلفة لبداية قصة، ممكن يفيدك رفع الحرارة؟'),
        answer: true,
        why: text('Higher temperature gives less likely words more chances. That can lead to surprising cominations. You still need to judge which opening fits the story.',' لما ترفع الحرارة، الكلمات الأقل احتمالاً بتاخد فرصة أكبر. ممكن تكتشف تعابير غير متوقّعة، وإنت بتقرّر أي بداية بتناسب القصة.'),
    },
    {
        title: text('Temperature limits', 'حدود تأثير الحرارة'),
        question: text('If a model gives the wrong date, does lowering temperature guarantee the right one?',       'إذا النموذج أعطاك تاريخ غلط، هل خفض الحرارة بيضمن إنّه يصحّحه؟'),
        answer: false,
        why: text('A wrong date can have the highest score. Temperature changes how tokens are chosen. Check the date against a reliable source. This lab repeats one fixed choice, while a language model updates its scores after each token.',       'ممكن التاريخ الغلط يكون صاحب أعلى درجة. الحرارة بتغيّر طريقة اختيار التوكنات. تأكّد من التاريخ بمصدر موثوق. هون منكرّر نفس الاختيار، بينما النموذج بيحدّث الدرجات بعد كل توكن.'),
    },
]

export function TemperatureLesson({lang}: {lang: 'ar' | 'en'}) {
    const ar = lang === 'ar'
    const {t} = useTranslation()
    const [busy, setBusy] = useState(false)
    const [progress, setProgress] = useState(() => readProgress('temperature-quiz'))
    const [index, setIndex] = useState(0)
    const [choice, setChoice] = useState<boolean>()
    const [correct, setCorrect] = useState(0)
    const step = steps[index]
    const finished = index === steps.length 

    async function advance() {
        if (busy) return 
        if (index === steps.length - 1){
            setBusy(true)
            try {
                const result = await recordAttempt('temperature-quiz', correct / steps.length * 100, 100)
                setProgress(result.progress)
            } finally {setBusy(false)}
        }
        setChoice(undefined)
        setIndex(finished ? 0 : index + 1)
        if(finished) setCorrect(0)
    }

    return (
        <Card className="panel grid min-w-0 gap-4" data-lesson="">
            <h2>
                {ar ? 'اختبر فهمك للحرارة' : 'Test your intuition'}
            </h2>
            <p className="text-sm text-secondary">
                {t('xp.quiz')} {t('practice.attempts')} · {progress.attempts}
                {progress.completedAt && '·' + t('practice.passed')}
            </p>
            {finished ? (
                <p role="status">
                    {ar ? 'إجابات صحيحة' : 'Correct answers'}
                    · <bdi dir="ltr">{correct} / {steps.length} </bdi>
                </p>
            ) : <>
                
                <p className="font-bold">
                    <bdi dir="ltr">
                        {index + 1} / {steps.length}
                    </bdi>
                    · {step.title[lang]}
                </p>

                <fieldset>
                    <legend className="mb-3">
                        {step.question[lang]}
                    </legend>

                    <div className="flex gap-2">
                        {[true, false].map(value => (
                            <Button key={String(value)} variant={choice === value ? 'primary' : 'outline'}
                            disabled={choice !== undefined} aria-pressed={choice === value}
                            onClick={() => {
                                setChoice(value)
                                if(value === step.answer) setCorrect(n => n + 1)
                            }}>
                                {value ? (ar ? 'نعم' : 'Yes') : (ar? 'لا' : 'No')}
                            </Button>
                        ))}
                    </div>
                </fieldset>

                <div role="status">
                    {choice !== undefined && <div className="rounded-xl bg-surface-container-low p-4">
                      <strong>
                        {choice === step.answer ? (ar ? 'صح!' : 'Correct!') : (ar ? 'مو تماماً' : 'Not quite')}  
                      </strong>    
                      <p>{step.why[lang]}</p>
                    </div>}
                </div>

            </>}
            {(finished || choice !== undefined)} && <div>
                <Button disabled={busy} onClick={advance}>
                    {finished ? (ar ? 'جرّب مرة تانية' : 'Try again') : index === steps.length - 1 ? (ar? 'شوف النتيجة' : 'See score') : (ar ? ' التالي': 'Next')}
                </Button>
            </div>
        </Card>
    )
}