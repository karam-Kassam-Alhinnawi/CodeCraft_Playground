import {useState} from 'react';
import type {ComponentProps} from 'react';

type BadgeProps = ComponentProps<'span'> & {
    variant?: 'neutral' | 'primary' | 'secondary' | 'success'
}

export function Badge({variant = 'neutral', className = "", ...props}: BadgeProps) {
    return <span {...props} className={`cc-badge ${className}`} data-variant={variant} />; 
}