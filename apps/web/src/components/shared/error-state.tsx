import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ErrorStateProps {
  title?: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Algo saiu do esperado',
  description,
  actionLabel,
  onAction,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        'rounded-2xl bg-red-50 px-5 py-4 text-red-900 ring-1 ring-red-100',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-full bg-white/80 p-2 text-red-600">
          <AlertTriangle className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-headline text-base font-bold">{title}</p>
          <p className="mt-1 text-sm text-red-800/90">{description}</p>
          {actionLabel && onAction && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4 border-red-200 bg-white text-red-700 hover:bg-red-100"
              onClick={onAction}
            >
              {actionLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
