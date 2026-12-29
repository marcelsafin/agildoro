import React, { useEffect, useRef, useState } from 'react';

export interface InlineEditableTextProps {
  value: string;
  onSave: (newValue: string) => void;
  inputAriaLabel: string;
  buttonClassName?: string;
  inputClassName?: string;
}

const FOCUS_RING_CLASSES =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950';

export const InlineEditableText: React.FC<InlineEditableTextProps> = ({
  value,
  onSave,
  inputAriaLabel,
  buttonClassName = '',
  inputClassName = '',
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const shouldRestoreFocusRef = useRef(false);
  const skipBlurSaveRef = useRef(false);

  useEffect(() => {
    if (!isEditing && shouldRestoreFocusRef.current) {
      shouldRestoreFocusRef.current = false;
      triggerRef.current?.focus();
    }
  }, [isEditing]);

  const startEditing = () => {
    setDraft(value);
    skipBlurSaveRef.current = false;
    setIsEditing(true);
  };

  const commitEdit = (restoreFocus: boolean) => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== value) {
      onSave(trimmed);
    }
    if (restoreFocus) {
      shouldRestoreFocusRef.current = true;
    }
    skipBlurSaveRef.current = true;
    setIsEditing(false);
  };

  const cancelEdit = () => {
    shouldRestoreFocusRef.current = true;
    skipBlurSaveRef.current = true;
    setDraft(value);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <input
        autoFocus
        type="text"
        aria-label={inputAriaLabel}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (skipBlurSaveRef.current) {
            skipBlurSaveRef.current = false;
            return;
          }
          commitEdit(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commitEdit(true);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            cancelEdit();
          }
        }}
        className={`bg-zinc-950 text-white border border-blue-500 rounded px-1.5 py-0.5 min-h-6 ${FOCUS_RING_CLASSES} ${inputClassName}`.trim()}
      />
    );
  }

  return (
    <button
      ref={triggerRef}
      type="button"
      onClick={startEditing}
      className={`text-left min-w-6 min-h-6 rounded cursor-text ${FOCUS_RING_CLASSES} ${buttonClassName}`.trim()}
    >
      {value}
    </button>
  );
};
