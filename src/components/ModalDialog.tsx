import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { ModalDialogProps } from '../types';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const isPointOutsideRect = (x: number, y: number, rect: DOMRect): boolean =>
  x < rect.left || x > rect.right || y < rect.top || y > rect.bottom;

export const ModalDialog: React.FC<ModalDialogProps> = ({
  isOpen,
  onClose,
  ariaLabelledBy,
  ariaDescribedBy,
  role = 'dialog',
  initialFocusRef,
  returnFocusFallbackRef,
  className = '',
  backdropClassName = 'backdrop:bg-black/80 backdrop:backdrop-blur-md',
  children,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const pointerDownOnBackdropRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const restoreFocus = useCallback(() => {
    const previousElement = previouslyFocusedRef.current;
    previouslyFocusedRef.current = null;

    if (previousElement && previousElement.isConnected) {
      previousElement.focus();
      return;
    }

    if (previousElement && returnFocusFallbackRef?.current?.isConnected) {
      returnFocusFallbackRef.current.focus();
    }
  }, [returnFocusFallbackRef]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        previouslyFocusedRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        dialog.showModal();
        if (initialFocusRef?.current) {
          initialFocusRef.current.focus();
        }
      }
    } else if (dialog.open) {
      dialog.close();
      restoreFocus();
    }
  }, [isOpen, initialFocusRef, restoreFocus]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog?.open) {
        dialog.close();
      }
      restoreFocus();
    };
  }, [restoreFocus]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (event: Event) => {
      event.preventDefault();
      onCloseRef.current();
    };

    const handleClose = () => {
      if (!dialog.open && isOpenRef.current) {
        onCloseRef.current();
      }
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
    };
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || event.target !== dialog) {
      pointerDownOnBackdropRef.current = false;
      return;
    }

    const rect = dialog.getBoundingClientRect();
    pointerDownOnBackdropRef.current = isPointOutsideRect(event.clientX, event.clientY, rect);
  };

  const handleClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    const startedOnBackdrop = pointerDownOnBackdropRef.current;
    pointerDownOnBackdropRef.current = false;

    const dialog = dialogRef.current;
    if (!startedOnBackdrop || !dialog || event.detail === 0 || event.target !== dialog) {
      return;
    }

    const rect = dialog.getBoundingClientRect();
    if (isPointOutsideRect(event.clientX, event.clientY, rect)) {
      onClose();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      (el) => el.offsetParent !== null || el.getClientRects().length > 0
    );

    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || !dialog.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !dialog.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      role={role}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      className={`m-auto bg-transparent p-0 border-0 text-inherit max-h-none overflow-visible ${backdropClassName} ${className}`.trim()}
    >
      {children}
    </dialog>
  );
};
