import {useState} from 'react'
import {sampleTokens} from '../engine/sampling'
import {Button, Card} from './ui'

type Run = ReturnType<typeof sampleTokens>
interface Props {
    lang: 'ar' | 'en'
    candidates: readonly {en: string; ar: string; z: number}[]
    temperature: number
    onSelect: (value: number) => void
    format: (p:number) => string
}

export function SamplingSimulator({lang, candidates, temperature, onSelect, format}: Props){
    const ar = lang === 'ar'
    const [runs, setRuns] = useState<Run[]>([])
    const [current, previous] = runs 
    const run = (size: number) => {
        const result = sampleTokens(candidates.map(item => item.z), temperature, size)
        setRuns(last => [result, ...last.slice(0,1)])
    }
    const label = (experiment: Run) => (
        <bdi dir="ltr">
            T = {experiment.temperature.toFixed(1)} · n = {experiment.size}
        </bdi>
    )
    const expected = ar ? 'الاحتمال' : 'Expected'
    const observed = ar ? 'النتيحة' : 'Observed'
    const prior = ar ? 'السابق' : 'Previous'

    return (
        <Card className="panel grid min-w-0 gap-4" data-simulator="">
            <h2>
                {ar ? 'جرّب سحب التوكنات' : 'Sample the next token'}
            </h2>

            <p>
                {ar 
                 ? 'كل سحبة بتكمّل نفس الجملة من البداية. اختار عدد السحبات، وبعدين كرّر التجربة لتقارن آخر نتيجتين.'
                 : 'Each draw finishes the same sentence independently. Choose a batch size, then run another batch to compare the last two results'
                }
            </p>

            <div className="flex flex-wrap items-center gap-2">
                <label className="flex flex-1 items-center gap-3">
                    <bdi dir="ltr" className="whitespace-nowrap font-bold">
                        T = {temperature.toFixed(1)}
                    </bdi>
                    <input type="range" dir="ltr" className="h-6 w-full min-w-20 accent-primary" 
                    aria-label={ar ? 'حرارة التجربة القادمة' : 'Next experiment temperature'}
                    min="0" max="2" step="0.1" value={temperature} onChange={event => onSelect(event.target.valueAsNumber)}/>
                </label>
            </div>
            <div className="flex flex-wrap gap-2">
                {[1,10,100,1000].map(size => (
                    <Button key={size} size="sm" variant={size === 100 ? 'primary' : 'outline'}
                    data-batch={size} onClick={() => run(size)}>
                        {ar ? 'اسحب' : 'Draw'} {size}
                    </Button>
                ))}
            </div>
            <div role="status" className="text-sm">
                {current ? <>
                  <strong>
                    {ar ? 'آخر تجربة' : 'Latest run'} · {label(current)}
                  </strong>
                  <p className="mt-2">
                    {ar ?  'كل صباح، أحب أشرب' : 'Every morning, I like to drink'}
                    <strong>
                        {candidates[current.preview[0]][lang]}
                    </strong>.
                  </p>
                  {current.size > 1 && <p className="mt-1">
                    {ar ? 'أول ٨ سحبات' : 'First 8 draws'} · {current.preview.map(i => candidates[i][lang]).join('·')}
                </p>}
                </> : (ar?  'ابدأ بعشر سحبات، وبعدين جرّب ألف بنفس الحرارة.' : 'Try 10 draws, then 1,000 at the same temperature.')}
            </div>
            {current && <>
              {current.temperature !== temperature && <p className="text-sm font-bold">
                     {ar ? 'غيّرت الحرارة. اسحب من جديد لتشوف تأثيرها. الأرقام تحت من آخر تجربة.' : 'Temperature changed. Draw again to test it. The results below still show the last run.'}
            </p>}
            {previous && <p className="text-sm">
              {ar ? 'التجربة السابقة' : 'Previous.run'} · {label(previous)}
            </p>}
            {candidates.map((item, i) => {
                const rows = [
                    {name: expected, p: current.probabilities[i], color: 'var(--color-primary)'},
                    {name: observed, p: current.counts[i] / current.size, color: 'var(--color-tertiary)'},
                    ...(previous ? [{name: prior, p:previous.counts[i] / previous.size, color: 'var(--color-outline)'}] : []),
                ]
            return (
                <div key={item.en} className="grid gap-1" data-token={item.en}>
                    <div className="flex justify-between">
                      <strong>{item[lang]}</strong>
                      <bdi dir="ltr" className="text-sm tabular-nums">
                        {current.counts[i]} / {current.size}
                      </bdi>
                    </div>
                    {rows.map(row => (
                        <div key={row.name} className="flex items-center gap-2 text-xs">
                            <span className="w-16">{row.name}</span>
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container-high" aria-hidden="true">
                                <div className="h-full rounded-full" style={{width: row.p * 100 + '%', backgroundColor: row.color}} />
                            </div>
                            <bdi dir="ltr" className="w-16 text-right tabular-nums">{format(row.p)}</bdi> 
                        </div>
                    ))}
                </div>
            )
            })}
            <p className="text-sm">
                {
                    ar
          ? 'النتيجة هي عدد مرات ظهور التوكن مقسوم على عدد السحبات. مع سحبات أكتر، النسب عادةً بتقرب من الاحتمالات، بس مو شرط بكل تجربة.'
          : 'Observed frequency is the count divided by the batch size. Larger batches tend to get close to the probabilities, though any one batch can still differ.'
                }
            </p>
            <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => run(current.size)}>
                    {ar ? 'اسحب من جديد' : 'Draw again'} ·{current.size}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setRuns([])}>
                 {ar ? 'امسح النتائج' : 'Clear runs'}
                </Button>
            </div>
            </>}
        </Card>
    )
}