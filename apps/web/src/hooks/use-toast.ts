'use client';

import { useToastStore } from '@/store/toast.store';

export function useToast() {
  const push = useToastStore((state) => state.push);

  return {
    success: (title: string, description?: string) =>
      push({ title, description, variant: 'success' }),
    error: (title: string, description?: string) =>
      push({ title, description, variant: 'error' }),
    info: (title: string, description?: string) =>
      push({ title, description, variant: 'info' }),
  };
}
