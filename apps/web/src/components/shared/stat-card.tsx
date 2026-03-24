import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon: LucideIcon;
  trend?: { value: number; label: string };
  className?: string;
}

export function StatCard({ title, value, description, icon: Icon, trend, className }: StatCardProps) {
  return (
    <Card className={cn('relative overflow-hidden border-none shadow-[0_20px_40px_rgba(15,23,42,0.03)]', className)}>
      <div className="absolute inset-y-0 left-0 w-1 rounded-full bg-secondary" />
      <CardContent className="p-6 md:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-on-surface-variant">
              {title}
            </p>
            <p className="mt-3 text-3xl font-extrabold tabular-nums">{value}</p>
            {description && (
              <p className="mt-1 text-xs text-on-surface-variant">{description}</p>
            )}
            {trend && (
              <p
                className={cn(
                  'mt-2 text-xs font-semibold',
                  trend.value >= 0 ? 'text-emerald-600' : 'text-destructive',
                )}
              >
                {trend.value >= 0 ? '+' : ''}
                {trend.value}% {trend.label}
              </p>
            )}
          </div>
          <div className="rounded-xl bg-surface-low p-3 text-secondary">
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
