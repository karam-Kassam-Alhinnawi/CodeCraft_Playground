const text = (en: string, ar: string) => ({en, ar})
const check = (en: string, ar: string, pattern: RegExp) => ({label: text(en, ar), pattern})

const workshop = check('AI workshop ', 'ورشة ذكاء اصطناعي', /ai workshop | workshop (?:on|about) ai |ل?ورشة (?:عمل )?(?:عن |لل)?(?:ال)?ذكاء (?:ال)?اصطناعي/u)
const beginners = check('For beginners', 'للمبتدئين', /beginners? | (?:لل|ال|ل)?مبتدي(?:ين|ون)?/u)
const table = check('Use a table', 'استخدم جدول', /table|tabular|(?:ب|بال|ال)?جدول/u)
const article = text(
    'A school library tested longer opening hours for four weeks. It stayed open until 6 PM instead of 4 PM. Average daily visits rose from 40 to 65. The school also started a book during the trial, so the lirarian could not tell which change brought in more readers.',
      'جرّبت مكتبة مدرسة تمديد الدوام لأربع أسابيع. صارت تسكّر الساعة ٦ المسا بدل ٤. ارتفع متوسط الزيارات اليومية من ٤٠ لـ٦٥. بنفس الفترة، المدرسة أطلقت نادي قراءة، فما قدرت أمينة المكتبة تحدّد أي تغيير جذب قرّاء أكتر.'
   
)

const record = text('Title: AI Basics · Lessons: 5 · Free: Yes', 'العنوان: AI Basics · عدد الدروس: ٥ · مجانية: نعم')
export const practicalIds = ['caption', 'marketing', 'json', 'summary', 'website'] as const
export type Practical = typeof practicalIds[number] 
export function isPractical(id: string):id is Practical {
    return practicalIds.some(key => key === id)
}

export const tasks = {
  caption: {
    title: text('Instagram caption', 'كابشن إنستغرام'),
    brief: text('Promote a free AI workshop to beginners. Ask for an Instagram caption ending with an invitation to register.',
      'روّج لورشة ذكاء اصطناعي مجانية للمبتدئين. اطلب كابشن إنستغرام ينتهي بدعوة للتسجيل.'),
    rules: {
      channel: check('Instagram caption', 'كابشن إنستغرام', /instagram caption|caption for instagram|(?:كابشن|وصف) (?:ل|علي )?انستغرام/u),
      workshop, beginners,
      free: check('Mention free entry', 'اذكر إنّها مجانية', /free|at no cost|مجاني(?:ة|ا)?|ببلاش/u),
      action: check('Invite registration', 'دعوة للتسجيل', /register|registration|sign up|(?:لل|ال|ل)?تسجيل|سجل(?:وا)?/u),
    },
    A: text('Write an Instagram caption about an AI workshop.', 'اكتب كابشن إنستغرام عن ورشة ذكاء اصطناعي.'),
    B: text('Write an Instagram caption for a free AI workshop for beginners. End with a call to register.',
      'اكتب كابشن إنستغرام عن ورشة ذكاء اصطناعي مجانية للمبتدئين. اختم بدعوة للتسجيل.'),
    basic: text('Join our AI workshop and explore new tools.', 'انضم لورشة الذكاء الاصطناعي واكتشف أدوات جديدة.'),
    result: text('Never written a prompt? Bring one idea to our free AI workshop and turn it into your first working prompt. No experience needed. Register through the link in our bio.',
      'لسّا ما كتبت أول برومبت؟ جيب فكرة وحدة لورشة الذكاء الاصطناعي المجانية، ومنحوّلها سوا لبرومبت فيك تجرّبه. ما بدك خبرة مسبقة. سجّل من الرابط بالبايو.'),
  },
  marketing: {
    title: text('Marketing plan', 'خطة تسويقية'),
    brief: text('Plan a seven-day Instagram campaign to get 20 registrations for an AI workshop. Request a table of actions.',
      'خطّط لحملة إنستغرام مدّتها سبعة أيام لجذب ٢٠ تسجيل لورشة ذكاء اصطناعي. اطلب جدول بالخطوات.'),
    rules: {
      plan: check('Marketing plan or campaign', 'خطة تسويق أو حملة', /marketing plan|campaign|خطة تسويق(?:ية)?|ل?حملة/u),
      workshop,
      channel: check('Instagram', 'إنستغرام', /instagram|(?:ال)?انستغرام/u),
      duration: check('Seven days', 'سبعة أيام', /(?:7|seven) days?|one week|(?:7|سبعة|سبع) ايام|اسبوع/u),
      goal: check('20 registrations', '٢٠ تسجيل', /(?:20|twenty) (?:registrations|sign ups)|(?:20|عشرين) (?:تسجيل(?:ا)?|مشترك)/u),
      table,
    },
    A: text('Make a marketing plan for an AI workshop.', 'اعمل خطة تسويق لورشة ذكاء اصطناعي.'),
    B: text('Create a seven-day Instagram campaign for an AI workshop. Target 20 registrations. Put daily actions in a table.',
      'خطّط لحملة على إنستغرام لمدة سبعة أيام لورشة ذكاء اصطناعي. الهدف ٢٠ تسجيل. اعرض الخطوات بجدول.'),
    basic: text('Announce the workshop, share a demo and remind followers to register.', 'أعلن عن الورشة، شارك تجربة، وذكّر المتابعين بالتسجيل.'),
    result: text('Day | Instagram action | Registration target\n1–2 | Post a demo Reel | 5\n3–4 | Answer questions in Stories | 6\n5–6 | Share a sample exercise | 5\n7 | Post a final reminder | 4\nTotal target: 20',
      'اليوم | نشاط إنستغرام | هدف التسجيلات\n١–٢ | ريل فيه تجربة | ٥\n٣–٤ | أسئلة وأجوبة بالستوري | ٦\n٥–٦ | مشاركة تمرين من الورشة | ٥\n٧ | تذكير أخير | ٤\nالهدف الكلي: ٢٠'),
  },
  json: {
    title: text('Structured JSON', 'توليد JSON منظّم'),
    brief: text('Convert the record below into one JSON object. Specify the exact keys and types. Request JSON only.',
      'حوّل السجل لكائن JSON واحد. حدّد أسماء الحقول وأنواعها واطلب JSON فقط.'),
    source: record,
    rules: {
      format: check('JSON only', 'JSON فقط', /json only|only json|json فقط|فقط json/u),
      title: check('title as a string', 'title نص', /title (?:as a |as )?(?:string|نص)|string title/u),
      lessons: check('lessons as a number', 'lessons رقم', /lessons (?:as a |as an |as )?(?:number|integer|رقم|عدد)|(?:number|integer) lessons/u),
      free: check('free as a boolean', 'free قيمة منطقية', /free (?:as a |as )?(?:boolean|قيمة منطقية|منطقي)|boolean free/u),
      record: check('Include AI Basics', 'اذكر AI Basics', /ai basics/u),
      value: check('Five lessons', 'خمسة دروس', /lessons (?:5|five)|(?:5|five) lessons|دروس (?:5|خمسة)|الدروس 5|(?:5|خمسة) دروس/u),
      access: check('Free course', 'الدورة مجانية', /free (?:yes|true)|free course|مجانية نعم|دورة مجانية/u),
    },
    A: text('Describe this course: AI Basics, five lessons, free course.', 'اوصف دورة مجانية اسمها AI Basics فيها خمسة دروس.'),
    B: text('Return JSON only. Fields: title as a string, lessons as a number, free as a boolean. '+record.en,
      'أرجع JSON فقط. الحقول: title نص، lessons رقم، free قيمة منطقية. '+record.ar),
    basic: text('AI Basics is a free course with five lessons.', 'AI Basics دورة مجانية فيها خمسة دروس.'),
    result: text('JSON', 'JSON'),
  },
  summary: {
    title: text('Article summary', 'تلخيص مقال'),
    brief: text('Summarize the article in three bullet points. Include both visit counts and explain why the cause is uncertain.',
      'لخّص المقال بثلاث نقاط. اذكر رقمي الزيارات ووضّح ليش السبب غير مؤكّد.'),
    source: article,
    rules: {
      task: check('Summarize', 'لخّص', /summari[sz]e|summary|لخص|تلخيص|ملخص/u),
      format: check('Three bullet points', 'ثلاث نقاط', /(?:3|three) bullets?(?: points)?|(?:ب|ال)?(?:3|ثلاث|ثلاثة) نقاط/u),
      before: check('40 visits before', '٤٠ زيارة قبل', /40|forty/u),
      after: check('65 visits after', '٦٥ زيارة بعد', /65|ل65|لل65|sixty five/u),
      caveat: check('Explain uncertainty', 'وضّح عدم اليقين', /uncertain(?:ty)?|unclear|cannot conclude|غير م[ؤو]كد|غير واضح|عدم اليقين/u),
      source: check('Mention the book club', 'اذكر نادي القراءة', /book club|نادي (?:ال)?قراءة/u),
    },
    A: text('Summarize the library article. '+article.en, 'لخّص مقال المكتبة. '+article.ar),
    B: text('Summarize this in three bullet points. Keep both visit counts and explain why the cause is uncertain. '+article.en,
      'لخّص المقال بثلاث نقاط. اذكر رقمي الزيارات ووضّح ليش السبب غير مؤكّد. '+article.ar),
    basic: text('The library saw more visitors during its trial.', 'زاد عدد زوّار المكتبة خلال التجربة.'),
    result: text('• The library stayed open two hours longer for four weeks.\n• Average daily visits rose from 40 to 65.\n• A book club launched at the same time, so the cause of the increase is unclear.',
      '• المكتبة مدّدت الدوام ساعتين لأربع أسابيع.\n• ارتفع متوسط الزيارات اليومية من ٤٠ لـ٦٥.\n• نادي القراءة انطلق بنفس الفترة، فسبب الزيادة غير مؤكّد.'),
  },
  website: {
    title: text('Website plan', 'تخطيط موقع'),
    brief: text('Plan a mobile-friendly portfolio website for a designer. Ask for a sitemap with a home page, projects and contact.',
      'خطّط لموقع أعمال لمصمّم، مناسب للموبايل. اطلب خريطة موقع فيها الرئيسية والمشاريع والتواصل.'),
    rules: {
      context: check('Designer portfolio', 'معرض أعمال مصمّم', /designer(?:['’]s)? portfolio|portfolio (?:website )?for a designer|(?:ل?موقع|ل?معرض) اعمال (?:ل)?مصمم/u),
      format: check('Sitemap', 'خريطة الموقع', /site ?map|خريطة (?:ال)?موقع/u),
      mobile: check('Mobile-friendly', 'مناسب للموبايل', /mobile|responsive|(?:لل|ال)?(?:موبايل|جوال|هاتف)|متجاوب/u),
      home: check('Home page', 'الرئيسية', /home(?: ?page)?|(?:ال)?رييسية/u),
      projects: check('Projects', 'المشاريع', /projects?|(?:و)?(?:ال)?مشاريع/u),
      contact: check('Contact', 'التواصل', /contact|(?:و)?(?:ال)?تواصل|اتصل بنا/u),
    },
    A: text('Plan a portfolio website for a designer.', 'خطّط لموقع أعمال لمصمّم.'),
    B: text('Create a mobile-friendly sitemap for a designer portfolio. Include Home, Projects and Contact.',
      'اعمل خريطة موقع لمعرض أعمال لمصمّم مناسبة للموبايل. ضمّن الرئيسية والمشاريع والتواصل.'),
    basic: text('Showcase your strongest work and add a short biography.', 'اعرض أفضل أعمالك واكتب نبذة قصيرة عنك.'),
    result: text('Home → Short introduction and one featured project.\nProjects → Single-column gallery with a case study per project.\nContact → Email link and a short form with large tap targets.',
      'الرئيسية ← نبذة قصيرة ومشروع مميّز.\nالمشاريع ← معرض بعمود واحد مع شرح لكل مشروع.\nالتواصل ← رابط بريد ونموذج قصير بأزرار سهلة اللمس.'),
  },
}
