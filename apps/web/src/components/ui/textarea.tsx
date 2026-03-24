import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => (
    <textarea
      className={cn(
        'flex min-h-[120px] w-full rounded-xl border border-outline-variant/25 bg-surface-lowest px-4 py-3 text-sm text-on-surface shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] placeholder:text-muted-foreground transition-all focus-visible:border-secondary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-secondary/10 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';

export { Textarea };
