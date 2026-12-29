import React from 'react';
import { ConfirmModalProps } from '../types';

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto bg-black/70 animate-in fade-in duration-500">
      <div className="bg-surface-canvas border border-border-control rounded-3xl p-6 sm:p-10 w-full max-w-sm my-auto flex flex-col items-center animate-in zoom-in-95 duration-500 shadow-2xl">
        <div className="mb-8 select-none text-center">
          <p className="text-[10px] font-bold text-text-muted uppercase tracking-[0.5em] leading-relaxed">
            Do you want to delete your project?
          </p>
        </div>

        <div className="flex items-center gap-12 sm:gap-16">
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="group flex flex-col items-center"
          >
            <span className="text-accent-danger group-hover:text-accent-danger transition-colors text-[10px] font-bold uppercase tracking-[0.4em] py-2">
              Yes
            </span>
            <div className="h-px w-0 bg-accent-danger group-hover:w-full transition-all duration-500" />
          </button>

          <button onClick={onClose} className="group flex flex-col items-center">
            <span className="text-text-muted group-hover:text-text-primary transition-colors text-[10px] font-bold uppercase tracking-[0.4em] py-2">
              No
            </span>
            <div className="h-px w-0 bg-text-primary group-hover:w-full transition-all duration-500" />
          </button>
        </div>
      </div>
    </div>
  );
};
