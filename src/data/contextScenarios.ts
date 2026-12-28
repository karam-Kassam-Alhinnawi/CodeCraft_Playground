import type {ContextExercise, ContextId} from '../engine/contextEvaluation'

const copy = (en: string, ar: string) => ({en, ar})
const card = (en: string, ar: string, english: string, arabic: string) => ({
    title: copy(en, ar), body: copy(english, arabic),
})

interface Scenario {
    title: ReturnType<typeof copy>
    brief: ReturnType<typeof copy>
    hint: ReturnType<typeof copy>
    rules: ContextExercise
    cards: Record<ContextId, ReturnType<typeof card>>
}

export const scenarios = {
    agency: {
        title: copy('Marketing agency','وكالة تسويق'),
        brief: copy('Prepare a seven-day launch plan for Bayt Coffee. Lead with the client brief, include the offer and customer objections, and leave visual production details out',
        ' حضّر خطة إطلاق لسبعة أيام لبنّ بيت. ابدأ بطلب العميل، وضيف تفاصيل العرض واعتراضات الزبائن. استبعد تفاصيل التصوير'
        ),
        hint: copy('Compare the approved budget and channels with the earlier proposal.', 'الاقتراح السابق.'),
        rules: {first: 'requirements', required: 
            ['requirements', 'company'], taskCards: ['feedback'], irrelevant: ['brand', 'irrelevant'], conflicts: ['conflict'] 
        },

    cards : {
        company: card('Launch offer', "عرض الاطلاق", 'Bayt Coffee sells a monthly tasting box for $18. First delivery is free. Customers can pause online', 'بنّ بيت بتبيع صندوق تذوّق شهري بـ١٨ دولار. أول توصيل مجاني، والمشترك بيقدر يوقف الاشتراك مؤقتاً من الموقع.'),
        conflict: card('Ealier proposal', 'الاقتراح السابق', 'Spend $500 on TikTok ads and optimize for views.', 'خصّص ٥٠٠ دولار لإعلانات تيك توك وركّز على المشاهدات.'),
        feedback: card('Customer interview', 'مقابلات الزبائن', 'Three shoppers hesitated because they thought the subscription could not be paused.',  'ثلاثة زبائن تردّدوا لأنهم اعتقدوا إنّه ما فيهم يوقفوا الاشتراك مؤقتاً.'),
        requirements: card('Client brief', 'طلب العميل', 'Get 25 trial orders in seven days. Use Instagram only, spend at most $150 and report daily orders.', 'الهدف ٢٥ طلب تجريبي خلال سبعة أيام. استخدم إنستغرام فقط، بميزانية أقصاها ١٥٠ دولار، وسجّل عدد الطلبات كل يوم.'),
        irrelevant: card('Office move', 'نقل المكتب', 'The agency is moving to a larger studio in June.', 'الوكالة رح تنتقل لاستوديو أكبر بشهر حزيران.'),
        example: card('Last campaign', 'الحملة السابقة', 'A short brewing demo led to six trial orders. A product photo led to two.', 'فيديو قصير لطريقة التحضير جاب ست طلبات تجريبية، وصورة المنتج جابت طلبين.'),
        brand: card('Photo direction', 'توجيهات التصوير', 'Use a walnut backdrop and warm side lighting in the product shoot.', 'استخدم خلفية خشب جوز وإضاءة جانبية دافية بتصوير المنتج'),
    },
    },

    research: {
        title: copy('University research', 'بحث جامعي'),
        brief: copy('Prepare a findings paragraph about study habits. Start with the study method, include the observed results and the supervisor`s limits. Exclude individual anecdites.', 'حضّر فقرة نتائج عن عادات الدراسة. ابدأ بمنهجية البحث، وضيف النتائج المسجّلة وحدود الاستنتاج اللي حدّدها المشرف. استبعد القصص الفردية.'),
        hint: copy('Can a voluntary survey prove that studying in groups caused the difference?', 'هل استبيان اختياري بيثبت إنّ الدراسة الجماعية هي سبب الفرق؟'),
        rules: {
            first: 'company', required: ['company', 'example'],
        taskCards: ['requirements'], irrelevant: ['irrelevant', 'feedback'], conflicts: ['conflict']},
        cards: {
            feedback: card('Student comment', 'تعليق طالب', '"I always do better when I study with my friends."', '«علاماتي دايماً أحسن لما بدرس مع رفقاتي».'),
            example: card('Recorded results', 'النتائج المسجلة', 'Thirty group learners reported an average of 78/100. Thirty solo learners reported 74/100.', '٣٠ طالب بيدرسوا ضمن مجموعات ذكروا متوسط ٧٨ من ١٠٠، و٣٠ بيدرسوا لحالهم ذكروا ٧٤ من ١٠٠.'),
            brand: card('Writing guide', 'دليل الكتابة', 'Use neutral language and report the difference in percentage points.', 'استخدم لغة محايدة وعبّر عن الفرق بالنقاط المئوية.'),
            company: card('Study method', 'منهجية البحث', 'A voluntary survey of 60 students at one university collected self-reported grades. Students chose thier own study method.', 'شارك ٦٠ طالب من جامعة واحدة باستبيان اختياري. كل طالب ذكر علامته واختار طريقة دراسته بنفسه.'),
            conflict: card('Draft headline', 'عنوان المسوّدة', 'State that group study raises grades by four points for every university student.','اكتب إنّ الدراسة الجماعية بترفع علامة كل طالب جامعي أربع نقاط.'),

            requirements: card('Supervisor`s limits', 'حدود الاستنتاج', 'Describe the association in this sample only. Do not claim causation or invent citiations.', 'اوصف العلاقة ضمن هالعيّنة فقط. ما تنسب الفرق لسبب محدّد ولا تضيف مراجع من عندك.'),

            irrelevant: card('Room booking', 'حجز القاعة', 'The seminar room seats 40 people and has two projectors','قاعة الندوة فيها ٤٠ كرسي وجهازين للعرض.'),
        },
    },
    website: {
        title: copy('AI website builder', 'بناء موقع بالذكاء الاصطناعي'),
        brief: copy('Brief a website builder on a bilingual bakery landing page. Put the page requirements first, include the visual identity and mobile usability findings, and exclude internal operations.', 
            'جهّز تعليمات لأداة بناء مواقع لصفحة مخبز بلغتين. ابدأ بمتطلبات الصفحة، وضيف الهوية البصرية ونتائج تجربة الموبايل. استبعد التفاصيل التشغيلية الداخلية'
        ),
        hint: copy('Which design would prevent a phone user from browsing the menu in Arabic?', 'أي تصميم بيمنع مستخدم الموبايل من تصفّح القائمة بالعربي؟'),
        rules: {first: 'requirements', required:
            ['requirements', 'brand'], taskCards: ['feedback'], irrelevant:
            ['company', 'irrelevant'], conflicts: ['conflict']
        },
        cards: {
            brand: card('Visual identity', 'الهوية البصرية', 'Use cream backgrounds, dark brown text and real bread photos. Keep the order button prominent.','استخدم خلفيات كريمية ونص بنّي غامق وصور خبز حقيقية. خلّي زر الطلب واضح'),
            company: card('Shift schedule', 'جدول المناوبات', 'The morning baker starts at 4AM and hands over at noon.', 'الخبّاز الصباحي بيبدأ الساعة ٤ الفجر وبيسلّم شغله الظهر'),

            requirements: card('Page requirements', 'متطلبات الصفحة', 'Build one mobile-first page with Arabic RTL and English LTR. Include a menu, opening hours and a WhatsApp order button.', 'ابنِ صفحة واحدة للموبايل أولاً، بالعربي من اليمين وبالإنجليزي من اليسار. ضيف قائمة المنتجات وأوقات الدوام وزر طلب عبر واتساب'),
            example: card('Approved layout', 'تصميم معتمد', 'A compact header keeps the language switch visible above the menu.', 'ترويسة صغيرة بتخلّي زر تغيير اللغة ظاهر فوق القائمة'),
            feedback: card('Mobile usability', 'تجربة الموبايل', 'Testers missed the order link at the bottom. Keep the actions reachable while scrolling', 'المستخدمين ما انتبهوا لرابط الطلب بآخر الصفحة. خلّي زر الطلب متاح أثناء التمرير.'),
            irrelevant: card('Equipment inventory', 'جرد المعدات', 'The storage room has twelve trays and two spare mixers.', 'بالمستودع ١٢ صينية وعجّانتين احتياط'),
            conflict: card('Legacy specification', 'مواصفات النسخة القديمة', 'Require a 1,440-pixel desktop screen. Use English only and hide teh menu on phones.', 'اشترط شاشة كمبيوتر بعرض ١٤٤٠ بكسل. استخدم الإنجليزي فقط واخفي القائمة عالموبايل'),

        },
    },
    support:{
        title: copy('Customer support assistant', 'مساعد خدمة العملاء'),
        brief: copy('Prepare a reply to a late delivery complaint. Start with the customer message, add the order status and current escalation policy. Leave out promotional material.', 'حضّر رد على شكوى تأخّر طلب. ابدأ برسالة العميل، وضيف حالة الطلب وسياسة التصعيد الحالية. استبعد المحتوى الترويجي.'),
        hint: copy('Check who can authorize a refund and whether a delivery date is confirmed.', 'تأكّد مين بيقدر يوافق على استرجاع المبلغ وإذا في موعد توصيل مؤكّد.'),
        rules: {first: 'feedback', required: ['feedback', 'company'], 
            taskCards: ['requirements'], irrelevant: ['irrelevant', 'example'],
            conflicts: ['conflict']
        },
        cards: {
            requirements: card('Escalation policy', 'سياسة التصعيد', 'After 48 hours without a scan, open a carrier inquiry. Only a supervisor can approve refunds. Never promise an unconfirmed date.', 'بعد ٤٨ ساعة بدون تحديث، افتح طلب متابعة مع شركة الشحن. المشرف وحده بيوافق على الاسترجاع. ما توعد بموعد غير مؤكّد.'),
            example: card('Promo template', 'نموذج ترويجي', '"Buy two accessories today and save 10%."', '«اشتري قطعتين اليوم ووفّر ١٠٪».'),
            conflict: card('Saved reply', 'رد محفوظ', 'Tell the customer the parcel will arrive tomorrow and confirm an immediate refund without approval.', 'أكّد للعميل إنّ الطرد رح يوصل بكرا وإنّ المبلغ رح يرجع فوراً بدون موافقة.'),
            brand: card('Support tone', 'اسلوب الرد', 'Acknowledge the inconvenience, explain the next step and avoid blaming the customer', 'اعتذر عن الإزعاج واشرح الخطوة الجاية بدون ما تلوم العميل.'),
            company: card('Order status', 'حالة الطلب', 'Order K-204 was last scanned 72 hours ago, The carrier has not confirmed a delivery date.',  'آخر تحديث للطلب K-204 كان من ٧٢ ساعة. شركة الشحن ما أكّدت موعد التوصيل.'),
            feedback: card('Customer message', 'رسالة العميل', '"My order is late and tracking has stopped. Can you tell me what happens next?"', '«طلبي تأخّر والتتبّع وقف. فيكم تخبروني شو الخطوة الجاية؟»'),
            irrelevant: card('Hiring update', 'خبر توظيف', 'The company is hiring a photographer next month.', 'الشركة رح توظّف مصوّر الشهر الجاي.'),

        },
    },
    social: {
        title: copy('Social media content creation', 'صناعة محتوى للسوشال ميديا'),
        brief: copy('Plan a 20-second Arabic Reel about improving prompts. Start with the audience question. Include the video brief, creator voice and before-and-after example. Skip team logistics.',
            'خطّط لريل عربي مدّته ٢٠ ثانية عن تحسين البرومبتات. ابدأ بسؤال الجمهور، وضيف طلب الفيديو وأسلوب الصانع ومثال قبل وبعد. استبعد تنسيق شغل الفريق.'
        ),
        hint: copy('Check the proposed runtime, language and final call to action against the video Brief.', 'قارن المدّة واللغة والدعوة بآخر الفيديو مع طلب الفيديو.'),
        rules: {first: 'feedback', required: ['feedback', 'requirements'], 
            taskCards: ['brand', 'example'], irrelevant: 
            ['company', 'irrelevant'], conflicts: ['conflict']
        },
        cards: {
            example: card('Before and after', 'قبل وبعد ', 'Before: "Help me study." After: "Turn these notes into three practice questions. Put the answers at the end."', 'قبل: «ساعدني أدرس». بعد: «حوّل هالملاحظات>> لثلاث أسئلة تدريبية وحطّ الأجوبة بالنهاية'),
            feedback: card('Audience question', 'سؤال الجمهور', '"Why do I keep getting generic answers when I ask AI to help me study"',
                '<<ليش كل ما بطلب من الذكاء الاصطناعي يساعدني بالدراسة بيعطيني أجوبة عامة؟>>'
            ),
            irrelevant: card('Editing handoff', 'تسليم المونتاج', 'Upload the raw footage to the shared folder by Tuesday.', 'ارفع اللقطات الخام للمجلّد المشترك قبل الثلاثاء.'),
            conflict: card('Sponsor draft', 'مسودة الراعي', 'Record a 90-second English ad and end with a paid subscription link.', 'سجّل إعلان بالإنجليزي مدّته ٩٠ ثانية واختم برابط اشتراك مدفوع.'),
            requirements: card('Video brief', 'طلب الفيديو', 'Write a 20-second Arabic Reel. Show one prompt rewrite on scren. End by asking viewers to comment "prompt" for a free template.', 'اكتب ريل بالعربي مدّته ٢٠ ثانية. اعرض تعديل برومبت واحد عالشاشة. اختم بطلب تعليق بكلمة «برومبت» للحصول على قالب مجاني.'),
            company: card('Production schedule', 'جدول الانتاج', 'The editor works on Tuesdays and the team review exports on Thursdays.', 'المونتير بيشتغل الثلاثاء والفريق بيراجع النسخ النهائية الخميس.'),
            brand: card('Creator voice','أسلوب الصانع','Use conversational Syrian Arabic. Open with a question and explain one concrete change in plain language.', 'استخدم لهجة سورية محكية. افتح بسؤال واشرح تعديل واحد بكلمات بسيطة.'),

        },
    },
} as const satisfies Record<string, Scenario>

export function scenarioFor(id: string): Scenario | undefined {
    return Object.prototype.hasOwnProperty.call(scenarios, id) ?
    scenarios[id as keyof typeof scenarios] : undefined 
}