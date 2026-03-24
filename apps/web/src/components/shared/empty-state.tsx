import { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'ambient-shadow rounded-[1.75rem] bg-surface-lowest px-6 py-12 text-center sm:px-10',
        className,
      )}
    >
      <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-surface-low text-on-surface-variant">
        <Icon className="h-9 w-9" />
      </div>
      <h3 className="text-2xl font-bold">{title}</h3>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-on-surface-variant">
        {description}
      </p>
      {actionLabel && onAction && (
        <div className="mt-8">
          <Button onClick={onAction}>{actionLabel}</Button>
        </div>
      )}
    </div>
  );
}
