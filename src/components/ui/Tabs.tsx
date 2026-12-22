import {useId, useRef, useState, type KeyboardEvent, type ReactNode} from 'react'

type TabItem = {
    id: string
    label: ReactNode
    content: ReactNode
    disabled?: boolean
}

type TabsProps = {
    items: TabItem[]
    label: string
    value?: string
    defaultValue?: string
    onValueChange?: (value: string) => void
    className?: string
}

export function Tabs ({
    items,
    label,
    value,
    defaultValue,
    onValueChange,
    className="",

}: TabsProps) {
    const id = useId()
    const [internalValue, setInternalValue] = useState(defaultValue)
    const buttons = useRef(new Map<string, HTMLButtonElement>())
    const enabled = items.filter((item) => !item.disabled)
    const requestedValue = value ?? internalValue
    const active = enabled.find((item) => item.id === requestedValue) ?? enabled[0]

    function select(next: string){
        if(next === active?.id) return
        if(value === undefined) setInternalValue(next)
        onValueChange?.(next)
    }

    function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: string){
        const index = enabled.findIndex((item) => item.id === current)
        const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
        let nextIndex: number

        switch(event.key){
            case 'Home':
                nextIndex = 0
                break
            case 'End':
                nextIndex = enabled.length - 1
                break
            case 'ArrowLeft':
                nextIndex = index + (rtl ? 1 : -1)
                break
            case 'ArrowRight':
                nextIndex = index + (rtl ? -1 : 1)
                break
            default: return
        }
        event.preventDefault();
        const next = enabled[(nextIndex + enabled.length) % enabled.length]
        if(!next) return
        buttons.current.get(next.id)?.focus()
        select(next.id)
    }

    return(
        <div className={`cc-tabs ${className}`}>
            <div className="cc-tabs__list" role="tablist" aria-label={label}>

                {items.map((item, index) => (
                    <button
                    key={item.id}
                    ref={(node) => {
                        if (node) buttons.current.set(item.id, node)
                            else buttons.current.delete(item.id)
                    }}
                    type="button"
                    id={`${id}-tab-$${index}`}
                    role="tab"
                    aria-selected={item.id === active?.id}
                    aria-controls={`${id}-panel-${index}`}
                    tabIndex={item.id === active?.id ? 0 : -1}
                    onClick={() => select(item.id)}
                    onKeyDown={(event) => handleKeyDown(event, item.id)}>
                        {item.label}
                    </button>
                ))}


            </div>
            {items.map((item, index) => (
                <div
                key={item.id}
                className="cc-tabs__panel"
                id={`${id}-panel-${index}`}
                role="tabpanel"
                aria-labelledby={`${id}-tab-${index}`}
                hidden={item.id !== active?.id}
                tabIndex={0}
                >{item.content}</div>
                ))}
        </div>
    )
}