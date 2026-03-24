'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api, getStoredAccessToken } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = useAuthStore((state) => state.logout);
  const setUser = useAuthStore((state) => state.setUser);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function validateSession() {
      const token = getStoredAccessToken();
      if (!token) {
        if (active) {
          logout();
          router.replace('/login');
        }
        return;
      }

      try {
        const { data } = await api.get('/auth/me');
        if (active) {
          setUser(data);
          setReady(true);
        }
      } catch {
        if (active) {
          logout();
          router.replace('/login');
        }
      }
    }

    void validateSession();

    return () => {
      active = false;
    };
  }, [logout, pathname, router, setUser]);

  if (!ready) {
    return (
      <div className="bg-auth-pattern flex min-h-screen items-center justify-center px-6">
        <div className="glass-panel ambient-shadow rounded-[1.75rem] px-8 py-10 text-center">
          <p className="text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-on-surface-variant">
            Secure session
          </p>
          <p className="mt-3 text-base font-semibold text-on-surface">
            Validando sessao...
          </p>
          <p className="mt-2 text-sm text-on-surface-variant">
            Conferindo credenciais e contexto da organizacao.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
