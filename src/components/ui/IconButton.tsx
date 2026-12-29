import React from 'react';

export interface IconButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-label'
> {
  ariaLabel: string;
  children: React.ReactNode;
  ref?: React.Ref<HTMLButtonElement>;
}

const FOCUS_RING_CLASSES =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950';

function markDecorativeSvgs(children: React.ReactNode): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (React.isValidElement<React.SVGProps<SVGSVGElement>>(child) && child.type === 'svg') {
      return React.cloneElement(child, { 'aria-hidden': true });
    }
    return child;
  });
}

export const IconButton: React.FC<IconButtonProps> = ({
  ariaLabel,
  children,
  className = '',
  type = 'button',
  ref,
  ...rest
}) => {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={ariaLabel}
      className={`inline-flex items-center justify-center min-w-6 min-h-6 ${FOCUS_RING_CLASSES} ${className}`.trim()}
      {...rest}
    >
      <span aria-hidden="true" className="inline-flex items-center justify-center">
        {markDecorativeSvgs(children)}
      </span>
    </button>
  );
};
