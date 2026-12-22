import type {ComponentProps} from 'react';

type LoadingSpinnerProps = Omit<ComponentProps<'span'>, 'children' | 'role'> & {
    label?: string
    size?: 'sm' | 'md' | 'lg'
}

export function LoadingSpinner({

    label,
    size = 'md',
    className = "",
    ...props
}: LoadingSpinnerProps) {
    return (
        <span
        {...props} 
        className={`cc-spinner ${className}`}
        data-size={size}
        role={label? 'status' :undefined }
        aria-hidden={label ? undefined : true}
        >
        <span className="cc-spinner__ring" aria-hidden="true"/> 
        {label && <span className="sr-only">{label}</span>}
        </span>
    )
}