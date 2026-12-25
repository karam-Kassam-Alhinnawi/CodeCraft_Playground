import {useMemo, useState} from 'react'
import {CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts'
import {softmax} from '../engine/softmax'

interface Props {
    candidates: readonly {en: string; ar: string; z: number}[]
    lang: 'ar' | 'en'
    temperature: number
    onSelect: (temperature: number) => void
    format: (probability: number) => string
}

const colors = ['var(--color-primary)', '#0d9488', '#d97706', '#9966dc', '#e34d76']
const ticks = [0, 0.5, 1, 1.5, 2]

export default function ProbabilityChart({candidates, lang, temperature, onSelect, format}: Props){
    const ar = lang === 'ar'
    const [focus, setFocus] = useState<number | null>(null)
    const data = useMemo(() => {
        const logits = candidates.map(item => item.z)
        return Array.from({length: 21},(_, step) => {
            const t = step / 10
            return {t, p: softmax(logits, t)}
        })
    },[candidates])
    const selected = data[Math.round(temperature * 10)]
    const title = ar ? 'كيف بتتغيّر الاحتمالات مع الحرارة؟' : 'How do probabilities change with temperature?'

    return (
        <figure className="grid min-w-0 gap-3 rounded-xl bg-surface-container-low p-3">
            <figcaption className="font-bold">{title}</figcaption>
            <div className="flex flex-wrap gap-2">
               {candidates.map((item, i) => (
                <button type="button" key={item.en} aria-pressed={focus === i} 
                className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm hover:underline aria-pressed:bg-surface-container-lowest aria-pressed:font-bold"
                onClick={() => setFocus(focus === i  ? null : i)}>
                    <span className="size-3 rounded-full" style={{backgroundColor: colors[i]}}/>
                    {item[lang]}
                </button>
               ))}
            </div>
            <div dir="ltr" className="min-w-0 text-xs" style={{height: 260}}>
                <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={data} margin={{top: 14, right: 14, bottom: 0, left: 0}} aria-label={title} onClick={state => {
                    const point = state.activeIndex == null ? undefined : data[Number(state.activeIndex)]; if (point) onSelect(point.t)
                   }}>
                    <CartesianGrid vertical={false} stroke="var(--color-outline)" strokeOpacity={0.28} strokeDasharray="4.4" />

                    <XAxis type="number" domain={[0,2]} dataKey="t" ticks={ticks} interval={0}
                      tickFormatter={v => Number(v).toFixed(1)}
                      tickLine={false} stroke="var(--color-secondary)" />   
                    
                    <YAxis domain={[0,1]} ticks={[0, .25, .5, .75, 1]} width={42} stroke="var(--color-secondary)"
                    tickFormatter={v => Math.round(v * 100) + '%'} tickLine={false} axisLine={false} />

                    <Tooltip isAnimationActive={false} content={({active, label}) => {
                        const row = data[Math.round(Number(label) * 10)]
                        if(!active || !row) return null
                        return (
                            <div dir={ar ? 'rtl' : 'ltr'} className="grid gap-1 rounded-xl bg-surface-container-lowest p-3 shadow-lg">
                                <bdi dir="ltr" className="font-bold">
                                    T = {row.t.toFixed(1)}
                                </bdi>
                                {candidates.map((item, i) => (
                                    <div className="flex justify-between gap-3" key={item.en}>
                                        {item[lang]}
                                        <bdi dir="ltr">
                                            {format(row.p[i])}
                                        </bdi>
                                    </div>
                                ))}
                            </div>
                        )
                    }} />

                    <ReferenceLine x={temperature} stroke="var(--color-on-surface)" strokeDasharray="5 3"/>
                    {candidates.map((item, i) => (
                        <Line key={item.en} name={item[lang]} dataKey={'p[' + i + ']'} type='linear' 
                        dot={false} stroke={colors[i]} strokeWidth={focus === i ? 4 : 2.5}
                        strokeOpacity={focus === null || focus === i ? 1 : .15}
                        isAnimationActive={false}/>
                    ))}
                    {candidates.map((item, i) => focus === null || focus === i ? (
                        <ReferenceDot key={item.en} x={temperature} y={selected.p[i]} r={4}
                        fill={colors[i]} stroke="var(--color-surface-container-lowest)" strokeWidth={1.5}/>
                    ): null)}
                    
                   </LineChart>
                </ResponsiveContainer>
            </div>
            <div className="text-center text-sm font-bold">
                   {ar ? 'درجة الحرارة' : 'Temperature'} · <bdi dir="ltr">
                    T = {temperature.toFixed(1)}
                   </bdi>
            </div>
            <p className="text-sm">
                {ar ? 'اضغط على الرسم لتختار درجة الحرارة، أو على اسم مشروب لتميّز خطّه. جرّب تقارن احتمال الشاي عند ٠٫٣ و١ و٢.'
                : 'Tap the chart to set the temperature or a drunk name to highlight its line. Compare tea at 0.3, 1 and 2.'    
            }
            </p>
        </figure>
    )
}