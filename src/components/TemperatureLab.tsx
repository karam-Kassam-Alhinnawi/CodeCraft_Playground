import { SamplingSimulator } from './SamplingSimulator'
import { TemperatureLesson } from './TemperatureLessons'
import { lazy, Suspense, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RotateCcw } from 'lucide-react'
import { softmax } from '../engine/softmax'
import { Button, Card, ProgressBar } from './ui'

const ProbabilityChart = lazy(() => import('./ProbabilityChart'))

// Each label stands for one candidate in a fictional five-token vocabulary.
const candidates = [
  { en: 'coffee', ar: 'القهوة', z: 3.2 },
  { en: 'tea', ar: 'الشاي', z: 2.6 },
  { en: 'water', ar: 'الماء', z: 2.1 },
  { en: 'juice', ar: 'العصير', z: 1.4 },
  { en: 'milk', ar: 'الحليب', z: 0.7 },
]
const logits = candidates.map(item => item.z)

const baseline = 1
const presets = [
  { en: 'Greedy', ar: 'اختيار حتمي', values: [0] },
  { en: 'Low', ar: 'منخفضة', values: [0.1, 0.2, 0.3, 0.5, 0.7] },
  { en: 'Standard', ar: 'عادية', values: [baseline] },
  { en: 'High', ar: 'مرتفعة', values: [1.5, 2] },
]

export function TemperatureLab() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'ar'
  const ar = lang === 'ar'
  const id = useId()
  const [temperature, setTemperature] = useState(baseline)
  const probabilities = softmax(logits, temperature)
  const winner = temperature === 0 ? candidates[probabilities.indexOf(1)] : undefined
  const percent = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 2 })
  const format = (p: number) => p > 0 && p < 0.0001 ? '< 0.01%' : percent.format(p)

  return (
    <div className="grid gap-4">
      <Card className="panel grid min-w-0 gap-4">
        <p>{t('lab.temperature.body')}</p>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={id} className="font-bold">{t('lab.temperature.name')}</label>
          <output htmlFor={id} dir="ltr" className="font-mono font-bold">T = {temperature.toFixed(1)}</output>
        </div>
        <input id={id} type="range" dir="ltr" min="0" max="2" step="0.1" value={temperature}
          className="h-6 w-full cursor-pointer accent-primary" onChange={event => setTemperature(event.target.valueAsNumber)} />
        <div dir="ltr" className="-mt-3 flex justify-between text-xs tabular-nums">
          <span>0.0</span><span>1.0</span><span>2.0</span>
        </div>
        <div className="flex flex-wrap gap-3 justify-between">
          {presets.map(group => (
            <fieldset key={group.en} className="min-w-0">
              <legend className="mb-2 text-sm font-bold">{group[lang]}</legend>
              <div className="flex flex-wrap gap-1">
                {group.values.map(value => (
                  <Button key={value} size="sm" variant={temperature === value ? 'primary' : 'outline'}
                    aria-pressed={temperature === value} onClick={() => setTemperature(value)}>
                    <bdi dir="ltr">{value.toFixed(1)}</bdi>
                  </Button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="flex-1 basis-48 text-sm">
            {winner ? (ar
              ? <>عند الصفر منختار <strong>{winner.ar}</strong> كل مرة لأنّها صاحبة أعلى درجة. إذا تساوت أعلى الدرجات، منختار أول توكن بينها.</>
              : <>At zero, we always pick <strong>{winner.en}</strong> because it has the highest score. If scores tie for first, the first tied token wins.</>)
              : temperature === baseline
                ? (ar ? 'عند ١ منستخدم الدرجات الأصلية.' : 'At 1, softmax uses the original scores.')
                : temperature < baseline
                  ? (ar ? 'أقل من ١، بيزيد احتمال الخيار الأول مقارنةً بالوضع العادي.' : 'Below 1, the leading token gains probability compared with the standard setting.')
                  : (ar ? 'فوق ١، بتتقارب احتمالات الخيارات.' : 'Above 1, the probabilities move closer together.')}
          </p>
          <Button size="sm" variant="ghost" onClick={() => setTemperature(baseline)}>
            <RotateCcw size={16} aria-hidden="true" />{t('editor.reset')}
          </Button>
        </div>
      </Card>
      <Card className="panel grid min-w-0 gap-4">
        <h2>{ar ? 'كل صباح، أحب أشرب' : 'Every morning, I like to drink'} {winner ? winner[lang] + '.' : '…'}</h2>
        <p className="text-sm">{ar
          ? 'هاي خمس توكنات افتراضية. لكل توكن درجة ثابتة قبل حساب الاحتمال اسمها لوجِت (z). جرّب تغيّر الحرارة وراقب احتمال القهوة.'
          : 'These five tokens have made-up scores called logits (z). The scores stay fixed. Change the temperature and watch the probability of coffee.'}</p>
        <Suspense fallback={<p role="status">{ar ? 'عم نحمّل الرسم…' : 'Loading chart…'}</p>}>
          <ProbabilityChart candidates={candidates} lang={lang} temperature={temperature}
            onSelect={setTemperature} format={format} />
        </Suspense>
        {candidates.map((item, index) => (
          <div key={item.en} className="grid gap-1">
            <div className="flex items-baseline gap-3">
              <strong>{item[lang]}</strong>
              <bdi className="text-sm opacity-75" dir="ltr">z = {item.z.toFixed(1)}</bdi>
              <bdi className="ms-auto font-bold tabular-nums" dir="ltr">{format(probabilities[index])}</bdi>
            </div>
            <ProgressBar aria-label={item[lang]} max={1} value={probabilities[index]} />
          </div>
        ))}
        <details className="rounded-xl bg-surface-container-low p-4">
          <summary className="cursor-pointer font-bold">{ar ? 'كيف منحسب الاحتمالات؟' : 'How does softmax work?'}</summary>
          <p dir="ltr" className="my-3 text-center font-mono">Pᵢ = exp(zᵢ / T) / Σⱼ exp(zⱼ / T) <small>(T &gt; 0)</small></p>
          <p>{ar
            ? 'منقسم كل درجة على حرارة أكبر من صفر، ومنرفع العدد e للناتج. بعدين منقسم كل قيمة على مجموع القيم الخمس. هيك مجموع الاحتمالات بيساوي ١ قبل التقريب.'
            : 'Divide each score by a positive temperature, then raise e to that power. Divide each result by the sum of all five results. The probabilities add up to 1 before rounding.'}</p>
        </details>
      </Card>
      <SamplingSimulator lang={lang} candidates={candidates} temperature={temperature} onSelect={setTemperature} format={format} />
      <TemperatureLesson lang={lang} />
    </div>
  )
}
