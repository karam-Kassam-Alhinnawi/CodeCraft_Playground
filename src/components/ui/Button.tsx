
import type {ComponentProps} from 'react';
import {LoadingSpinner} from './LoadingSpinner'

type ButtonProps = ComponentProps<'button'> & {
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost'
    size?: 'sm' | 'md' | 'lg'
    loading?: boolean
}

export function Button({
variant = 'primary', 
size = 'md',
loading = false,
disabled, 
type = 'button',
className = '',
children,
...props

}: ButtonProps){
   
    return (
        <button {...props} type={type} className={`cc-button ${className}`}
        data-variant={variant} data-size={size} disabled={disabled || loading} aria-busy={loading}>

            {loading && <LoadingSpinner size="sm"/>}
            {children}
        </button>    )
        
}