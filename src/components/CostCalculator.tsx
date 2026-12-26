import {useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Input} from './ui'
import '../styles/cost-calculator.css'

const defaults = {input: '1000', output:'500', inputPrice: '1', outputPrice: '4', requests: '100', days: '30'}
const fields = ['input', 'output', 'inputPrice', 'outputPrice', 'requests', 'days'] as const
type Field = typeof fields[number]
const isRate = (key: Field) => key === 'inputPrice'|| key === 'outputPrice'

function parse(key: Field, raw: string){
    const value = raw.trim().replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
    .replace(/[٫,]/, '.')
    if(isRate(key)) {
        if(!/^(?:\d+(?:\.\d{0,6})?|\.\d{1,6})$/.test(value)) return null 
        const [whole, fraction = ""] = value.split('.')
        return BigInt((whole || '0') + fraction.padEnd(6, '0'))
    }
    if(!/^\d+$/.test(value)) return null
    const n = BigInt(value)
    if(key === 'days' && (n < 1n || n > 31n)) return null
    return n
}
function money(value: bigint, currency: string, locale: string) {
    const scale = 1_000_000_000_000n
    const fraction = String(value % scale).padStart(12, '0').replace(/0+$/, "").padEnd(2, '0')
    const digits = new Intl.NumberFormat(locale, {useGrouping: false})
    const format = new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        currencyDisplay: 'code',
        minimumFractionDigits: 2,
    })
    return format.formatToParts(value / scale).map(part => 
        part.type === 'fraction' ? fraction.replace(/\d/g, d=> digits.format(Number(d))) : part.value
    ).join("")
}

export function CostCalculator({tokens}: {tokens?: number}){
    const {t, i18n} = useTranslation()
    const [values, setValues] = useState(defaults)
    const [linked, setLinked] = useState(true)
    const [currency, setCurrency] = useState('USD')
    const current = {...values, input: linked ? String(tokens ?? "") : values.input}
    const numbers = fields.map(key => parse(key, current[key]))
    const [input, output, inputPrice, outputPrice, requests, days] = numbers

    const inCost = input === null || inputPrice === null ? null : input * inputPrice
    const outCost = output === null || outputPrice === null ? null : output * outputPrice
    const single = inCost === null || outCost === null ? null : inCost + outCost
    const daily = single === null || requests === null ? null : single * requests
    const monthly = daily === null || days === null ? null : daily * days

    const display = (amount: bigint | null) => amount === null ? '—':
    money(amount, currency, i18n.resolvedLanguage ?? 'ar')
    
    return (
        <section className="cost-calculator">
            <div className="cost-header">
                <h2>{t('cost.title')}</h2>
                <label>{t('cost.currency')}
                    <select dir="ltr" value={currency} onChange={event => setCurrency(event.target.value)}>
                        {['USD', 'EUR', 'GBP', 'AED', 'SAR', 'SYP'].map(code => <option key={code}>{code}</option>)}
                    </select>
                </label>
            </div>

            <p>{t('cost.note')}</p>
            <label className="cost-link">
                <input type="checkbox" checked={linked} onChange={event => {
                    if(!event.target.checked && tokens !== undefined) setValues({...values, input: String(tokens)}) 
                    setLinked(event.target.checked)
                }} />
                {t('cost.link')}
            </label>

            <div className="cost-fields">
                {fields.map((key, index) => {
                    const automatic = key === 'input' && linked 
                    const issue = key === 'days' ? 'daysError' : isRate(key) ? 'priceError' : 'integerError'
                    return (
                        <Input key={key} name={key} label={t(`cost.${key}`)} dir="ltr" maxLength={24} inputMode={isRate(key) ? 'decimal' : 'numeric'} readOnly={automatic} 
                        value={current[key]} placeholder={automatic ? '—' : undefined} onChange={event => setValues({...values, [key]: event.target.value})}
                        error={!automatic && numbers[index] === null ? t(`cost.${issue}`) : undefined}
                        />
                    )
                })}
            </div>

            <dl className="cost-results" aria-live="polite" aria-atomic="true">
                {([['single', single], ['daily', daily], ['monthly', monthly]] as const).map(([key, amount]) => (
                    <div key={key}>
                        <dt>{t(`cost.${key}`)}</dt>
                        <dd>
                            <bdi>
                                {display(amount)}
                            </bdi>
                        </dd>
                    </div>
                ))}
            </dl>
            <small>
                {t('cost.breakdown')}
                <bdi>
                    {display(inCost)}
                </bdi>
                + <bdi>
                    {display(outCost)}
                </bdi>
            </small>
        </section>
    )
}