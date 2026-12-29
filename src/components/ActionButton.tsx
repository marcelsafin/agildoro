import React from 'react';

export type ActionButtonVariant = 'default' | 'primary' | 'move';

export interface ActionButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'type'
> {
  type?: 'button' | 'submit' | 'reset';
  variant?: ActionButtonVariant;
}

const VARIANT_CLASSES: Record<ActionButtonVariant, string> = {
  default:
    'text-[10px] uppercase font-bold text-zinc-500 hover:text-zinc-300 disabled:text-zinc-700',
  primary:
    'text-[10px] uppercase font-bold flex items-center gap-1 text-blue-500 hover:text-blue-400 disabled:text-zinc-600',
  move: 'p-1 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:text-zinc-700 disabled:hover:text-zinc-700 disabled:hover:bg-transparent',
};

const BASE_CLASSES =
  'inline-flex items-center justify-center rounded transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed';

export const ActionButton = React.forwardRef<HTMLButtonElement, ActionButtonProps>(
  ({ type = 'button', variant = 'default', className = '', ...props }, ref) => {
    const classes = `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${className}`.trim();
    return <button ref={ref} type={type} className={classes} {...props} />;
  }
);

ActionButton.displayName = 'ActionButton';
