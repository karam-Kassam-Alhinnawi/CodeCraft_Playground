import {useId, type ReactNode} from 'react'

export type FieldOptions = {
    label?: ReactNode
    description?: ReactNode
    error?: ReactNode
    fieldClassName?: string
}

type FieldProps = FieldOptions & {
    id?: string
    describedBy?: string
    children: (props: {id: string, 'aria-describedby'?: string}) => ReactNode
}

export function Field ({
    id, label, description, error, fieldClassName="",
    describedBy, children,
} : FieldProps) {
    const generatedId = useId()
    const fieldId = id ?? generatedId 
    const descriptionId = description ? `${fieldId}-description` : undefined
    const errorId = error ? `${fieldId}-error` : undefined
    const descriptionIds = [describedBy, descriptionId, errorId].filter(Boolean).join('')

    return (
        <div className={`cc-field ${fieldClassName}`}>
           {label && <label className="cc-field__label" htmlFor={fieldId}>{label}</label>}
           {children ({id: fieldId, 'aria-describedby': descriptionIds || undefined})}
           {description && <span className="cc-field__description" id={descriptionId}>{description}</span>}
           {error && <span className="cc-field__error" id={errorId}>{error}</span>}
        </div>
    )
}