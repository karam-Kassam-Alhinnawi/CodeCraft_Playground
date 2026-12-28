import type {ContextId, ExerciseId} from '../engine/contextEvaluation'
const pair = (en: string, ar: string) => ({en, ar})
const arabic = (text: string) => pair(text, text)
type Copy = ReturnType<typeof pair>
interface Guide {
    why: Partial<Record<ContextId, Copy>>
    output: Copy
}

const workshop = {
    requirements: pair('The brief sets the Arabic word limit and tells readers how to register.', 'الطلب بيحدّد طول النص العربي وطريقة التسجيل.'),
    company: pair('Readers need the time, time zone and online format to plan ahead.', 'حتى يخطّطوا للحضور، لازم يعرفوا الموعد وتوقيت دمشق وإنّ الورشة أونلاين.'),
    brand: pair('A friendly, direct tone helps beginners follow the invitation without inflated promises.', 'الأسلوب البسيط والمباشر بيوصل الدعوة للمبتدئين بدون مبالغة.'),
}

export const contextFeedback: Record<ExerciseId, Guide> = {
    agency:{
        why: {
            requirements: pair('The order target, channel and spending cap determine what the campaign can do.', 'هدف الطلبات والمنصّة وسقف الإنفاق بيحدّدوا شو ممكن نعمل بالحملة.'),
            company: pair('The price and free first delivery give shoppers a concrete offer.',
                'السعر والتوصيل الأول المجاني بيوضّحوا العرض للمشتري.'),
            feedback: pair('People hesitate because they think they cannot pause. Address that concern before asking for an order.', 'الناس متردّدة لأنّها مفكّرة إنّها ما بتقدر توقف الاشتراك مؤقتاً. وضّح هالنقطة قبل طلب الشراء.'),
        },
        output: pair('Goal: 25 trial orders on Instagram in seven days. Days 1-2: introduce the $18 monthly tasting box and free first delivery. Days 3-5: show how to pause online. Days 6-7: repeat the post that drove the most orders. Cap spending at $20 a day ($140 total) and log orders daily', 'الهدف 25 طلب تجريبي عبر إنستغرام خلال أسبوع. أول يومين منعرّف بصندوق التذوّق الشهري بـ18 دولار والتوصيل الأول المجاني. من اليوم الثالث للخامس منشرح كيف نوقف الاشتراك مؤقتاً أونلاين. بآخر يومين منعيد نشر المنشور اللي جاب أكتر طلبات. سقف الإنفاق 20 دولار باليوم، يعني 140 بالأسبوع، ومنسجّل الطلبات يومياً.'),
    }, 
    research: {
        why: {
            company: pair("The voluntary sample and self-reported grades limit how far the findings apply.", 'المشاركة اختيارية والعلامات من الطلاب نفسهم، فصعب نعمّم النتيجة.'),
            example: pair('Both group averages are needed to calculate the difference.', 'لازم نعرف متوسط كل مجموعة لنحسب الفرق'),
            requirements: pair('Students chose how to study, so the survey cannot isolate the effect of studying in groups.', 'الطلاب اختاروا طريقة الدراسة بنفسهم، فالدراسة ما بتعزل أثر الدراسة الجماعية.'),
        },
        output: pair('In a voluntary survey at one university, 30 students who studied in groups reportede an average of 78/100. The 30 who studied alone reported 74/100. The four-percentage-point gap describes this sample. Self-selection prevents a causal conclusion.',
    
          'في استبيان اختياري بجامعة واحدة، بلغ متوسط العلامات التي أبلغ عنها 30 طالباً درسوا ضمن مجموعات 78 من 100، مقابل 74 من 100 لدى 30 درسوا بمفردهم. يقتصر فرق النقاط المئوية الأربع على هذه العينة، واختيار الطلاب لطريقة دراستهم يمنع استنتاج علاقة سببية.'),
    },
    website: {
        why: {
            requirements: pair('The builder needs both reading directions and the sections visitors will use.', 'الأداة بحاجة لاتجاه الكتابة بكل لغة والأقسام اللي رح يستخدمها الزوّار.'),
            brand: pair('Color and photography choices make the page recognizable as this bakery.', 'الألوان وصور الخبز بتعطي الصفحة هوية المخبز.'),
            feedback: pair('Testers missed the footer link. The ordering action needs to stay within reach.',' المستخدمين ما انتبهوا للرابط بآخر الصفحة. لازم زر الطلب يضل بمتناولهم.'),
        },
        output: pair('Build one mobile-first bakery page. Switch between Arabic RTL and English LTR. Show real bread photos, the menu and opening hours in dark brown on cream. Keep a prominent WhatsApp order button visible while scrolling.',
'صمّم صفحة واحدة للمخبز تبدأ من شاشة الموبايل. بدّل بين العربية من اليمين والإنجليزية من اليسار. اعرض صور حقيقية للخبز والقائمة وساعات الدوام بنص بني غامق على خلفية كريمية. خلّي زر الطلب عبر واتساب واضح وثابت أثناء التمرير.'),

    },

        support: {
      why: {
        feedback: pair('The customer asks what happens next. A tracking update alone leaves that unanswered.', 'العميل عم يسأل عن الخطوة الجاية. تحديث التتبّع لحاله ما بيجاوب على سؤاله.'),
        company: pair('The last scan tells you whether the order qualifies for an inquiry.', 'وقت آخر تحديث بيحدّد إذا صار فينا نفتح استفسار.'),
        requirements: pair('The policy defines when to contact the carrier and who can approve a refund.', 'السياسة بتحدّد إمتى نتواصل مع شركة الشحن ومين بيقدر يوافق على استرجاع المبلغ.'),
      },
      output: pair('I’m sorry your order is late. Tracking for K-204 hasn’t updated in 72 hours, beyond our 48-hour threshold. I’ll open an inquiry with the carrier now and share their update. They haven’t confirmed a delivery date yet.',
        'منعتذر عن تأخير طلبك K-204. مرّت 72 ساعة على آخر تحديث، وهي أكتر من مهلة الـ48 ساعة. رح نفتح استفسار مع شركة الشحن هلّق ونخبرك بأول تحديث. لسه ما أكّدوا موعد التوصيل.'),
    },


    social: {
        why: {
            feedback: pair('The audience questions gives the opening a specific problem to solve.', 'سؤال الجمهور بيعطي المقدّمة مشكلة واضحة نحلّها.'),
            requirements: pair('The brief sets the duration, on-screen rewrite and final call to action.', 'الطلب بيحدّد المدّة والتعديل عالشاشة وشو نطلب من المشاهد بالنهاية.'),
            brand: pair('The creator explains one change in everyday Syrian Arabic so viewers can try it immediately.', 'شرح تعديل واحد باللهجة السورية البسيطة بيخلّي المشاهد يجرّبه فوراً.'),
            example: pair('Showing both prompts makes the change visible and easy to copy.', 'عرض الطلب قبل وبعد بيوضّح الفرق وبيسهّل تطبيقه.'),
        },
    output: arabic('٠–٤ ثواني | ليش كل ما بطلب من الذكاء الاصطناعي يساعدني بالدراسة بيعطيني جواب عام؟\n٤–١٦ ثانية | عالشاشة، بدّل «ساعدني أدرس» بـ«حوّل هالملاحظات لثلاث أسئلة تدريبية وحطّ الأجوبة بالآخر». هيك حدّدت شو بدك يطلع معك بالضبط.\n١٦–٢٠ ثانية | اكتب prompt بالتعليقات لنبعتلك القالب المجاني.'),
  },
announcement : {
    why: workshop,
    output: arabic('بدّك تتعلّم تكتب طلب واضح للذكاء الاصطناعي؟ انضمّ لورشة خطوة المجانية للمبتدئين، السبت الساعة ٦ المسا بتوقيت دمشق. رح نتدرّب سوا أونلاين لمدة ساعة. سجّل من الرابط بالبايو.'),
},
reassurance: {    why: { ...workshop, feedback: pair('Beginners may assume they need coding experience unless you address it directly.', 'المبتدئين ممكن يفكّروا إنهم بحاجة لخبرة برمجية إذا ما وضّحت هالنقطة.') },
output: arabic('ما بتعرف تبرمج؟ ما في مشكلة، ما بدك أي خبرة سابقة. بورشة خطوة المجانية رح نتعلّم نكتب طلبات واضحة للذكاء الاصطناعي. منلتقي أونلاين السبت الساعة ٦ المسا بتوقيت دمشق لمدة ساعة. سجّل من الرابط بالبايو.'),},
voice: {
    why: { ...workshop, example: pair('Past openings show how to invite readers in with a question and a small action.', 'المقدّمات السابقة بتورجيك كيف تبدأ بسؤال وتدعو القارئ لخطوة بسيطة.') },
    output: arabic('عندك فكرة ومحتار كيف تشرحها للذكاء الاصطناعي؟ جيبها معك عالورشة المجانية وخلّينا نحوّلها سوا لطلب واضح. سجّل من الرابط بالبايو.'),
  },
}
