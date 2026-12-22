import {useEffect, useId, useRef, type ReactNode} from 'react';

import { Button } from './Button';

type ModalProps = {
    open: boolean
    onClose: () => void
    title: ReactNode
    description?: ReactNode
    closeLabel?: ReactNode
    children: ReactNode
    footer?: ReactNode
    closeOnBackdrop?: boolean
    className?: string
}

export function Modal({
    open,
    onClose,
    title,
    closeLabel,
    description,
    children,
    footer,
    closeOnBackdrop = true,
    className = "",

}: ModalProps) {
    const titleId = useId();
    const descriptionId = useId();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const pressedBackdrop = useRef(false);

    useEffect(() => {
        const dialog = dialogRef.current;
        if(!open || !dialog) return

        dialog.showModal()

        return () => {
            if(dialog.open) dialog.close();

        }
    }, [open]);

    return (
        <dialog
        ref={dialogRef}
        className={`cc-modal ${className}`}
        aria-labelledby = {titleId}
        aria-descriebdby = {description ? descriptionId : undefined}
        onClose =  {(event) => {
            event.preventDefault()
            onClose()
        }}
        onPointerDown = {(event) => {
            pressedBackdrop.current = event.target === event.currentTarget
        }}
        onClick={(event) => {
            if (closeOnBackdrop && pressedBackdrop.current && event.target === event.currentTarget) {
                onClose()
            }
            pressedBackdrop.current = false
        }}
        >

            <div className="cc-modal__panel">
                <header className="cc-modal__header">
                    <h2 id={titleId} className="cc-modal__title">{title}</h2>
                    <Button 
                    variant="ghost"
                    size="sm"
                    className="cc-modal__close"
                    aria-label={closeLabel}
                    onClick={onClose}>
                        <span aria-hidden="true">x</span>
                    </Button>
                </header>
                {description && <p className="cc-modal__description" id={descriptionId}>{description}</p>}
                <div>{children}</div>
                {footer && <footer className="cc-modal__footer">{footer}</footer>}
            </div>
        </dialog>
    )
}