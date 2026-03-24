'use client';

import * as Toast from '@radix-ui/react-toast';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToastStore } from '@/store/toast.store';
import { cn } from '@/lib/utils';

const TOAST_VARIANTS = {
  success: {
    icon: CheckCircle2,
    container: 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-100',
    iconClass: 'text-emerald-600',
  },
  error: {
    icon: XCircle,
    container: 'bg-red-50 text-red-900 ring-1 ring-red-100',
    iconClass: 'text-red-600',
  },
  info: {
    icon: Info,
    container: 'bg-surface-lowest text-on-surface ring-1 ring-outline-variant/20',
    iconClass: 'text-secondary',
  },
} as const;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const items = useToastStore((state) => state.items);
  const dismiss = useToastStore((state) => state.dismiss);

  return (
    <Toast.Provider swipeDirection="right" duration={3500}>
      {children}
      {items.map((item) => {
        const variant = TOAST_VARIANTS[item.variant ?? 'info'];
        const Icon = variant.icon;

        return (
          <Toast.Root
            key={item.id}
            open
            onOpenChange={(open) => {
              if (!open) {
                dismiss(item.id);
              }
            }}
            className={cn(
              'ambient-shadow data-[state=open]:animate-in data-[state=closed]:animate-out data-[swipe=end]:animate-out group grid w-[360px] grid-cols-[auto_1fr_auto] items-start gap-3 rounded-2xl px-4 py-4 shadow-lg',
              variant.container,
            )}
          >
            <div className={cn('mt-0.5 rounded-full bg-white/70 p-2', variant.iconClass)}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <Toast.Title className="text-sm font-semibold">{item.title}</Toast.Title>
              {item.description ? (
                <Toast.Description className="mt-1 text-sm opacity-85">
                  {item.description}
                </Toast.Description>
              ) : null}
            </div>
            <Toast.Close className="rounded-full p-1 text-on-surface-variant transition-colors hover:bg-black/5">
              <X className="h-4 w-4" />
            </Toast.Close>
          </Toast.Root>
        );
      })}
      <Toast.Viewport className="fixed bottom-4 right-4 z-[100] flex max-h-screen w-[390px] flex-col gap-3 outline-none" />
    </Toast.Provider>
  );
}
