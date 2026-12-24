import {useId, useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Button} from './ui'
import type {TokenMap} from '../engine/tokenMap'
import '../styles/token-view.css'

const palette =  ['#9fcaff', '#90e9c9', '#ffcf88', '#d2baff', '#ffb9cf', '#91e4f3']
const color = (index: number) => palette[index%palette.length]
const pageSize = 80
const visible = (s: string) => s.replace(/ /g, '·').replace(/\n/g,'↵').replace(/\t/g, '⇥').replace(/\r/g, '␍')

function highlight(first: number, last: number){
    if(first === last) return color(first)
        const width = 100 / (last-first +1 )
    const bands = Array.from({length: last-first + 1}, (_, i) => 
      color(first + i) + "" + i * width + '%' + (i+1) * width + '%')
    return 'linear-gradient(135deg,' + bands.join(',') + ')'
}

export function TokenView({ids, map}: {ids: number[]; map: TokenMap}){
    const {t, i18n} = useTranslation()
    const [start, setStart] = useState(0)
    const [active, setActive] = useState<number>()
    const tipId = useId()
    const end = Math.min(start + pageSize, ids.length)
    const piece = active === undefined ? undefined : map.pieces[active]

    const number = new 
    Intl.NumberFormat(i18n.resolvedLanguage, {maximumFractionDigits: 2})
    const count = map.characters 
    const ratio = count === null || !ids.length ? '—':
    number.format(count / ids.length)
    function page (offset: number) {
        setActive(undefined)
        setStart(offset)
    }
    return (
        <section className="token-view" aria-label={t('tv.title')}>
            <div className="tv-heading">
                <h2>{t('tv.title')}</h2>
                <span>{t(map.graphemes ? 'tv.chars' : 'tv.points')}
                <bdi>{count ?? '—'}</bdi></span>
                <span>{t('tv.ratio')}

                    <strong>
                        <bdi>
                            {ratio}
                        </bdi>
                    </strong>
                </span>
            </div>
            {!ids.length ? <p>{t('tv.empty')}</p> : (
                <>
                 {count !== null && <div dir="auto" className="tv-text">
                      {map.runs.map(({text, first, last}, i) => (
                        <span key={i} style={{background: highlight(first, last)}}
                        data-selected={active !== undefined && first <= active && active <= last}
                        onPointerEnter={() => setActive(first)}
                        onPointerLeave={() => setActive(undefined)}
                        onClick={() => setActive(first)}
                        >
                            {text}
                        </span>
                      ))}
                    </div>}
                    <p>{t('tv.guide')}</p>
                    {map.pieces.some(p => p.shared) && <small>{t('tv.split')}</small>}
                    <div className="tv-strip" dir="ltr">
                        {map.pieces.slice(start, end).map((token, n) => {
                            const i = start + n 
                            return(
                                <button key={i} type="button" style={{background: color(i) }}
                                aria-label={t('tv.token') + '' + (i+1) + ',ID' + ids[1]}
                                aria-describedby={i === active ? tipId : undefined}
                                onPointerEnter={e => {if (e.pointerType !== 'touch') setActive(i) }}
                                onPointerLeave={e => {if(e.pointerType !=='touch') setActive(undefined)}}

                                onFocus={() => setActive(i)} onBlur={() => setActive(undefined)}

                                onKeyDown={e => {if(e.key === 'Escape') setActive(undefined)}}

                                onClick={() => setActive(i)}>
                                    {token.shared && <span aria-hidden="true">◫ </span>}{ids[i]}
                                    </button>
                            )
                        })}
                    </div>

                    <div className="tv-tip-slot">
                        {piece && active !== undefined ? (
                            <div id={tipId} role="tooltip" className="tv-tip">
                                <strong>
                                    {t('tv.token')} 
                                    <bdi>{active + 1}</bdi>
                                </strong>

                                <code dir="ltr">
                                    ID {ids[active]}
                                </code>
                                {piece.fragment && <bdi>{visible(piece.fragment)}</bdi>}

                                <span>
                                    {t('tv.bytes')} <bdi dir="ltr">
                                        {piece.start}-{piece.end - 1}
                                    </bdi>
                                </span>

                                <code dir="ltr">
                                    {piece.hex}
                                </code>
                                {piece.shared && <span>{t('tv.shared')}</span>}
                            </div>
                        ): <small>{t('tv.inspect')}</small> }
                            
                    </div>
            {ids.length > pageSize && <div className="token-tools">
                 <Button size="sm" disabled={!start} onClick={() => page(start-pageSize)}>{t('tv.prev')}</Button>
               
                 <bdi dir="ltr">{start + 1}-{end} / {ids.length}</bdi>
               
                 <Button size="sm" disabled={end === ids.length}
                 onClick={() => page(end)}>
                    {t('tv.next')}
                 </Button>
                </div>}
                </>
            )}
        </section>
    )
}