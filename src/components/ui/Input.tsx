import type { ComponentProps } from 'react';

import {Field, type FieldOptions} from './Field'

type InputProps = Omit<ComponentProps <'input'>, 'children'> & FieldOptions

export function Input ({
    id,
    label,
    description, 
    error,
    fieldClassName,
    className = "",
    type= 'text',
    'aria-describedby': describedBy,
    'aria-invalid': invalid,
    ...props
}: InputProps) {
    return(
        <Field
        id={id}
        label={label}
        description={description}
        error={error}
        fieldClassName={fieldClassName}
        describedBy={describedBy}
      >

           {(field) => (
            <input 
            {...props}
            {...field}
            type={type}
            className={`cc-field__control ${className}`}
            aria-invalid={error ? true : invalid}
            />
           )}

      </Field>
    )
}