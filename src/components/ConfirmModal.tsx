import React, { useId, useRef } from 'react';
import { ConfirmModalProps } from '../types';
import { ModalDialog } from './ModalDialog';

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  isDestructive = false,
  returnFocusFallbackRef,
}) => {
  const titleId = useId();
  const messageId = useId();
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      role="alertdialog"
      ariaLabelledBy={titleId}
      ariaDescribedBy={messageId}
      initialFocusRef={cancelButtonRef}
      returnFocusFallbackRef={returnFocusFallbackRef}
      className="w-[calc(100%-2rem)] max-w-[420px]"
      backdropClassName="backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="bg-black border border-zinc-800/50 rounded-3xl p-10 flex flex-col items-center animate-in zoom-in-95 duration-500 shadow-2xl">
        <div className="mb-8 text-center space-y-3">
          <h2
            id={titleId}
            className="text-xs font-bold text-zinc-200 uppercase tracking-[0.35em] leading-relaxed"
          >
            {title}
          </h2>
          <p id={messageId} className="text-sm text-zinc-400 leading-relaxed">
            {message}
          </p>
        </div>

        <div className="flex items-center gap-12">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={onClose}
            className="group flex flex-col items-center"
          >
            <span className="text-zinc-400 group-hover:text-white transition-colors text-[10px] font-bold uppercase tracking-[0.35em] py-2">
              Cancel
            </span>
            <div className="h-px w-0 bg-white group-hover:w-full transition-all duration-500" />
          </button>

          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="group flex flex-col items-center"
          >
            <span
              className={`${
                isDestructive
                  ? 'text-red-500/80 group-hover:text-red-400'
                  : 'text-blue-400/80 group-hover:text-blue-300'
              } transition-colors text-[10px] font-bold uppercase tracking-[0.35em] py-2`}
            >
              {confirmLabel}
            </span>
            <div
              className={`h-px w-0 ${
                isDestructive ? 'bg-red-500' : 'bg-blue-400'
              } group-hover:w-full transition-all duration-500`}
            />
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
