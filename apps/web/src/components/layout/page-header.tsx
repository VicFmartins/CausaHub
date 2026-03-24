import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  eyebrow?: string;
}

export function PageHeader({
  title,
  description,
  action,
  className,
  eyebrow,
}: PageHeaderProps) {
  return (
    <div className={cn('flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between', className)}>
      <div className="space-y-2">
        {eyebrow ? (
          <span className="text-[0.6875rem] font-bold uppercase tracking-[0.24em] text-on-surface-variant/70">
            {eyebrow}
          </span>
        ) : null}
        <h2 className="text-3xl font-extrabold tracking-tight text-on-surface">{title}</h2>
        {description && (
          <p className="max-w-2xl text-sm leading-6 text-on-surface-variant">{description}</p>
        )}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}
