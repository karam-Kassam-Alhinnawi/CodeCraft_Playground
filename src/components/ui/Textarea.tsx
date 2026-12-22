import type {ComponentProps} from 'react'

import {Field, type FieldOptions} from './Field'

type TextareaProps = Omit<ComponentProps<'textarea'>, 'children'> & FieldOptions

export function Textarea ({
    id,
    label,
    description,
    error,
    fieldClassName,
    className = "",
    rows = 4, 
    'aria-describedby': describedBy,
    'aria-invalid': invalid,
    ...props
}:TextareaProps) {
    return (
        <Field 
        id={id}
        label={label}
        description={description}
        error={error}
        fieldClassName={fieldClassName}
        describedBy={describedBy}>

            {(field) => (
                <textarea
                {...props} {...field} rows={rows} className={`cc-field__control cc-field__control--multiline ${className}`} aria-invalid={error ? true : invalid}/>
            )}
        </Field>
    )
}