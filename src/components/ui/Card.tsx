import type {ComponentProps} from 'react';

type CardProps = ComponentProps<'div'> & {
    variant?: 'default' | 'subtle' | 'glass'
}


export function Card ({variant = 'default', className = "", ...props}: CardProps) {
  
     return <div {...props} className={`cc-card ${className}`} data-variant={variant} />;
}

