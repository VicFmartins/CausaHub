import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-br from-primary-container to-slate-800 text-primary-foreground shadow-[0_12px_24px_rgba(15,23,42,0.16)] hover:-translate-y-0.5 hover:shadow-[0_18px_30px_rgba(15,23,42,0.18)]',
        destructive:
          'bg-destructive text-destructive-foreground shadow-[0_12px_24px_rgba(186,26,26,0.14)] hover:-translate-y-0.5',
        outline:
          'border border-outline-variant/30 bg-surface-lowest text-on-surface shadow-sm hover:bg-surface-low hover:-translate-y-0.5',
        secondary:
          'bg-surface-lowest text-secondary shadow-sm ring-1 ring-outline-variant/20 hover:bg-surface-low hover:-translate-y-0.5',
        ghost: 'text-on-surface-variant hover:bg-surface-low hover:text-on-surface',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-11 px-5 text-sm',
        sm: 'h-9 px-3.5 text-xs',
        lg: 'h-12 px-7 text-base',
        icon: 'h-11 w-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
