import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface NativeSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
  compact?: boolean;
}

function getSelectedLabel(
  children: React.ReactNode,
  value: string | number | readonly string[] | undefined
): React.ReactNode {
  const target = value !== undefined && value !== null ? String(value) : undefined;
  let firstLabel: React.ReactNode = null;
  let matchedLabel: React.ReactNode = null;

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement<{ value?: string | number; children?: React.ReactNode }>(child)) {
      return;
    }
    const optVal = child.props.value !== undefined ? String(child.props.value) : undefined;
    if (firstLabel === null) firstLabel = child.props.children;
    if (target !== undefined && optVal === target) {
      matchedLabel = child.props.children;
    }
  });

  return matchedLabel ?? firstLabel;
}

export const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, wrapperClassName, compact = false, value, children, disabled, ...props }, ref) => {
    const selectedLabel = getSelectedLabel(children, value);

    return (
      <div
        className={cn(
          'relative inline-flex w-full min-w-0 items-center justify-between gap-1.5 rounded-lg border border-input bg-background text-foreground shadow-2xs transition-colors',
          disabled
            ? 'opacity-50 cursor-not-allowed'
            : 'hover:border-border/90 hover:bg-accent/35 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/35',
          compact ? 'h-7 px-2.5 text-[11px] font-semibold' : 'h-9 px-3 text-xs font-medium',
          wrapperClassName
        )}
      >
        <span className="min-w-0 flex-1 truncate text-left leading-normal">{selectedLabel}</span>
        <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <select
          ref={ref}
          value={value}
          disabled={disabled}
          className={cn(
            'absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed',
            className
          )}
          {...props}
        >
          {children}
        </select>
      </div>
    );
  }
);
NativeSelect.displayName = 'NativeSelect';
