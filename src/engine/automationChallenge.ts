import {Position, type Edge} from '@xyflow/react'
import type {AgentNode, Kind} from './agentWorkflow'
import { initial } from './verification'

const copy = (en: string, ar: string) => ({en, ar})

export type Copy = ReturnType<typeof copy>
export const actions = {
    escalate: copy('Human review', 'مراجعة بشرية'),
    reply: copy('Draft reply', 'مسودة رد'),
    caption: copy('Draft caption', 'اكتب منشور'),
    review: copy('Review queue', 'قائمة المراجعة'),
    billing: copy('Billing', 'الفوترة'),
    general: copy('General', 'عام')
}

export type Action = keyof typeof actions

export function previewAction(action: Action, text: string, ar: boolean): string {
    switch(action){
        case 'escalate':
            return ar ? 'معاينة تحويل لموظف الدعم — ' + text : 'Preview for a support specialist —' + text
        case'reply' : 
        return ar? 'مسودة رد على «' + text + '» — شكراً لتواصلك معنا. ممكن تبعتلنا رقم الطلب لنتابع حالته؟' : 'Draft for "'+text+'"— Thanks for reaching out. Could your share your order number so we can check its status?'
        
        case 'caption': 
        return ar ? 'عم تتعلّم ' + text + '؟ جرّب تشرح الفكرة بكلماتك، واطلب من الذكاء الاصطناعي يسألك ٣ أسئلة عنها. احفظ المنشور لتجرّبها اليوم.' :
        'Learning' + text + '? Explain one idea in your own words, then ask AI for three practice questions. Save this for your next study sessions.'

        case 'review': 
        return ar ? 'بانتظار مراجعة المحرّر — ' + text : 'Awaiting editor review —' + text 

        case 'billing': 
        case 'general':
            return '[' + actions[action][ar?'ar':'en'] + ']' + text

    }
}

export const exercises = ['support', 'content', 'email'] as const 
export type Exercise = typeof exercises[number]
export type Activity = 'study' | Exercise
type Challenge = {
    title: Copy
    brief: Copy 
    hint: Copy
    keyword?: Copy
    model?: Action
    tool: Action
    cases: {input: Copy; expected: Action[]; branch?: 'yes' | 'no'}[]
}

export const challenges: Record<Exercise, Challenge> = {
    support: {
        title: copy('Customer support automation', 'أتمتة خدمة العملاء'),
        brief: copy('Edit the Condition so messages containing "refunt" go to a human. For other order questions, draft a reply asking for the order number.',  'عدّل الشرط حتى تتحوّل الرسائل اللي فيها كلمة «استرجاع» لموظف الدعم. لباقي الاستفسارات، حضّر مسودة رد بتطلب رقم الطلب.'),
        hint: copy('The starter keyword "order" also catches routine questions. Look for the request type instead.', 
                'كلمة «طلب» موجودة كمان بالاستفسارات العادية. دور على الكلمة اللي بتحدّد نوع المشكلة.'
        ),
        keyword: copy('order', 'طلب'),
        model: 'reply', 
        tool: 'escalate',

        cases: [
            {input: copy('I need a refund for a damaged mug.', 'بدي استرجاع المبلغ لأن الكوب مكسور'), branch: 'yes', expected: ['escalate']
            },
            {input: copy('Where is my order?', 'وين صار طلبي؟'), branch: 'no', expected: ['reply']},
            {input: copy('REFUND requested for a duplicate order.', 'بدي استرجع ثمن الطلب المكرر'), branch: 'yes', expected: ['escalate']}
        ],
    },

    content: {
        title: copy('AI content creation', 'صناعة المحتوى بالذكاء الاصطناعي'),
        brief: copy('Turn each study topic into a caption with teh AI Mode. Pass the draft to the review queue, then display the preview. Repair the missing links.',
            'حوّل كل موضوع لمنشور باستخدام نموذج الذكاء الاصطناعي. مرّر المسودة لقائمة المراجعة واعرض النتيجة. كمّل الروابط الناقصة.'
        ), 
        hint: copy('Connect Input to AI Model , then AI Model to Tool. The editor must receive the caption, not just its topics.',
               'وصّل المدخلات بالنموذج، وبعدين النموذج بالأداة. لازم يوصل للمحرّر المنشور كامل.'
        ),
        model: 'caption', tool: 'review',
        cases: [
            {input: copy('prompt writing', 'كتابة البرومبتات'), expected: ['caption', 'review']},
            {input: copy('machine learning', 'تعلّم الآلة'), expected: ['caption', 'review']},
            {input: copy('the water cycle', 'دورة المياه'), expected: ['caption', 'review']},
        ],
    },
    email: {
        title: copy('Email classification', 'تصنيف الإيميلات'),
        brief: copy('Wire both exits of the Condition. Subjects containing "invoice" need the Billing label. Everything else goes to General. Preserve the subject', 
              'وصّل فرعي الشرط. العناوين اللي فيها كلمة «فاتورة» لازم تاخد تصنيف «الفوترة». الباقي تصنيفه «عام». حافظ على العنوان الأصلي.'),
        hint: copy('Connect Yes to Billing and No to General. A price question alone is not an invoice.', 'وصّل «نعم» بالفوترة و«لا» بالعام. السؤال عن السعر لحاله ما بيعتبر فاتورة.'),
        keyword: copy('invoice', 'فاتورة'),
        tool: 'billing',
        cases: [
            {input: copy('Invoice for December', 'فاتورة شهر كانون الأول'), branch: 'yes', expected: ['billing']},
            {input: copy('Price of the next workshop?', 'كم سعر الورشة الجاية؟'), branch: 'no', expected: ['general']},
            {input: copy('Re: Updated INVOICE #24', 'رد على فاتورة رقم ٢٤'), branch: 'yes', expected: ['billing']}
        ],
    },
}

export function exerciseData(id: Exercise, type: Kind):
AgentNode['data'] {
    const challenge = challenges[id]
    if(type === 'userInput') return {
        initial: challenge.cases[0].input
    }
    if(type === 'condition') return {
        initial: challenge.keyword ?? copy('study', 'دراسة')
    }
    if (type === 'tool') return {action: challenge.tool}
    if(type === 'model') return {
        action: challenge.model ?? 'reply'
    }
    return {}
}

export function exerciseGraph(id: Exercise, compact: boolean) {
    const {Right, Left, Bottom, Top} = Position
    const nodes: AgentNode[] = []
    const edges: Edge[] = []
    function put(type: Kind, key: string, column: number, row: number, target = Top, source = Bottom, action?:Action){
        const data = exerciseData(id, type)
        if(action) data.action = action
        nodes.push({type, id: key, data, targetPosition: target, sourcePosition: source, position: {x: column * (compact ? 242 : 330), y: row * (compact ? 150 : 165)}})
    }
    function link(source: string, target: string, sourceHandle?: string){
        edges.push({id: source + '-' + target, source, target, sourceHandle})
    }
    put('trigger', 'start', 0,0,Top,Right)
    put('userInput', 'topic', 1,0, Left)
    link('start', 'topic')
    if(id === 'content') {
        put('model', 'draft', 1, 1, Top, Left)
        put('tool', 'queue', 0, 1, Right)
        put('result', 'preview', 0, 2)
        link('queue', 'preview')
    } else {
        put('condition', 'check', 1,1,Top,Left)
        put('tool', 'matched', 0, 1, Right)
        put(id === 'support' ? 'model' : 'tool', 'fallback', 1,2, Top, Bottom, id === 'email' ? 'general' : 'reply')
        put('result', 'left', 0,2)
        put('result', 'right', 1,3)
        link('topic', 'check')
        link('matched', 'left')
        link('fallback', 'right')
        if(id === 'support') {
            link('check', 'matched', 'yes')
            link('check', 'fallback', 'no')
        }
    }
    return {nodes, edges}
}