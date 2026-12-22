import {useId, type ComponentProps, type ReactNode} from 'react'

type ProgressBarProps = Omit<ComponentProps<'progress'>, 'children' | 'max' | 'value'> & {
   max?: number
   value?: number
   label?: ReactNode
   showValue?: boolean
}

export function ProgressBar({
    value,
    max=100,
    label,
    className="",
    showValue = false,
    ...props
}: ProgressBarProps) {
    const labelId = useId()
    const limit = Number.isFinite(max) && max > 0 ? max : 100
    const current = value !== undefined && Number.isFinite(value)
    ? Math.min (Math.max(value, 0 ), limit) : undefined
    const hasLabel = label != null
    const showPercentage = showValue && current !== undefined

    return (
        <div className={`cc-progress ${className}`}>
            {(hasLabel || showPercentage) && (
                <div className="cc-progress__labels">
                    {hasLabel && <span id={labelId}>{label}</span>}
                    {showPercentage && <bdi dir="ltr" aria-hidden="true"> {Math.round(current / limit * 100)}% </bdi>}
                </div>
            )}
            <progress {...props} className="cc-progress__track" max={limit} value={current} aria-labelledby={props['aria-labelledby'] ?? (hasLabel ? labelId : undefined)} />
        </div>
    )
}