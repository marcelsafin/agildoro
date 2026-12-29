import React from 'react';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  showLabel?: boolean;
  variant?: 'box' | 'dot';
  className?: string;
  labelClassName?: string;
  id?: string;
}

const FOCUS_RING_CLASSES =
  'peer-focus-visible:ring-2 peer-focus-visible:ring-blue-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-zinc-950';

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  label,
  showLabel = false,
  variant = 'box',
  className = '',
  labelClassName = '',
  id,
}) => {
  return (
    <label
      htmlFor={id}
      className={`group/checkbox relative inline-flex items-center min-w-6 min-h-6 cursor-pointer select-none ${
        showLabel ? 'gap-3' : 'justify-center shrink-0'
      } ${className}`.trim()}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer absolute inset-0 w-full h-full opacity-0 cursor-pointer m-0"
      />
      {variant === 'dot' ? (
        <span
          aria-hidden="true"
          className={`w-2.5 h-2.5 rounded-full border transition-all shrink-0 ${FOCUS_RING_CLASSES} ${
            checked
              ? 'bg-blue-600 border-blue-600'
              : 'bg-zinc-950 border-zinc-800 group-hover/checkbox:border-zinc-500'
          }`}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`w-3.5 h-3.5 border rounded-sm flex items-center justify-center transition-colors shrink-0 ${FOCUS_RING_CLASSES} ${
            checked
              ? 'bg-zinc-700 border-zinc-700'
              : 'border-zinc-600 group-hover/checkbox:border-zinc-400'
          }`}
        >
          {checked && (
            <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
            </svg>
          )}
        </span>
      )}
      {showLabel ? (
        <span className={labelClassName}>{label}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </label>
  );
};
