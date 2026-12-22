import {cloneElement, useEffect, useId, useState, type ReactElement, type ReactNode} from 'react'

type TooltipProps = {
    content: ReactNode
    children: ReactElement<{'aria-describedby'?: string}>
}

export function Tooltip({content, children}: TooltipProps) {
    const tooltipId = useId()
    const [hovered, setHovered] = useState(false)
    const [focused, setFocused] = useState(false)
    const [dismissed, setDismissed] = useState(false)
    const visible = (hovered || focused) && !dismissed

    useEffect(() => {
        if(!visible) return
        function handleEscape(event: KeyboardEvent) {
            if(event.key === 'Escape' && !event.defaultPrevented){
                setDismissed(true)
                event.preventDefault()
            }
        }
        document.addEventListener('keydown', handleEscape)
        return () => document.removeEventListener('keydown', handleEscape)
    }, [visible])


    const describedBy = [children.props['aria-describedby'], tooltipId].filter(Boolean).join('')

    return(
        <span
        className="cc-tooltip"
        onPointerEnter={(event) => {
            if(event.pointerType === 'touch') return
            setHovered(true)
            setDismissed(false)
        }}
        onPointerLeave={() => setHovered(false)}
        onFocus={()=> {
            setFocused(true)
            setDismissed(false)
        }}
        onBlur={() => setFocused(false)}
        >

            {cloneElement(children, {'aria-describedby': describedBy})}

             <span id={tooltipId} role="tooltip" className="cc-tooltip__position" hidden={!visible}>
                <span className="cc-tooltip__bubble">{content}</span>
             </span>

        </span>
    )
}