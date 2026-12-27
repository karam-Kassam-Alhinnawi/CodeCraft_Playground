import {useId, useState} from 'react'
import {useTranslation} from 'react-i18next'
import { ProgressBar } from './ui'
import '../styles/context-window.css'

const sizes = {
    '4K': 4096,
    '8K': 8192,
    '32K': 32768,
    '128K': 131072, 
    '1M': 1000000
}

export function ContextWindow({used}: {used?: number}){
    const {t, i18n} = useTranslation()
    const name = useId()
    const [capacity, setCapacity] = useState<number>(sizes['4K'])
    const format = new Intl.NumberFormat(i18n.resolvedLanguage)
    const remaining = used === undefined ? undefined : capacity - used

    const percent = used === undefined ? '—':
    new Intl.NumberFormat(i18n.resolvedLanguage, {
        style: 'percent', maximumFractionDigits: 4,
    }).format(used / capacity)
    
    const state = remaining === undefined ? 'pending' : 
    remaining < 0 ? 'over' : remaining === 0 ? 'full' : 'available'

    const usage = remaining === undefined ? '—':
    remaining === 0 ? t('windowMeter.full'): 
    t(remaining < 0 ? 'windowMeter.over' : 'windowMeter.left', {n: format.format(Math.abs(remaining))}
    )

    return (
        <section className="window-meter" data-state={state}>
            <fieldset>
                <legend>{t('windowMeter.title')}</legend>
                <div className="window-options">
                    {Object.entries(sizes).map(([label, size]) => (
                        <label key={label}>
                            <input type="radio" name={name} checked={capacity === size}
                            value={size} onChange={() => setCapacity(size)}/>
                            <bdi dir="ltr">{label}</bdi>
                        </label>
                    ))}
                </div>
            </fieldset>

            <div className="window-stats" role="status" aria-atomic="true">
                <span>{t('windowMeter.used')}

                    <bdi dir="ltr">
                        {used === undefined ? '—' : format.format(used)} / 
                        {format.format(capacity)}
                    </bdi>
                </span>
                <strong>{percent}</strong>
                <span>{usage}</span>
            </div>
            <ProgressBar value={used ?? 0} max={capacity} aria-label={t('windowMeter.title')}
            aria-valuetext={percent + '·' + usage} aria-hidden={used === undefined} />
            <small>{t('windowMeter.note')}</small>
        </section>
    )
}  