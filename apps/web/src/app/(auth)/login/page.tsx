'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Loader2, Lock, Mail } from 'lucide-react';
import { AuthResponse, Organization } from '@causahub/shared-types';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/shared/form-field';
import { Input } from '@/components/ui/input';
import { api, getApiErrorMessage, getStoredAccessToken } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { useOrganizationStore } from '@/store/organization.store';

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const setActiveOrganizationId = useOrganizationStore(
    (state) => state.setActiveOrganizationId,
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!getStoredAccessToken()) {
      return;
    }

    api
      .get('/auth/me')
      .then(() => {
        router.replace('/dashboard');
      })
      .catch(() => {
        // Session validation is handled by protected routes.
      });
  }, [router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { data } = await api.post<AuthResponse>('/auth/login', {
        email,
        password,
      });

      login(data.user, data.tokens);

      try {
        const organizations = await api
          .get<Organization[]>('/organizations')
          .then((response) => response.data);
        if (organizations[0]) {
          setActiveOrganizationId(organizations[0].id);
        }
      } catch {
        // The workspace can still be selected after login if this request fails.
      }

      router.push('/dashboard');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'E-mail ou senha invalidos.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-auth-pattern relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-12">
      <div className="pointer-events-none absolute right-[-10%] top-[-10%] h-[40vh] w-[40vw] rounded-full bg-blue-200/50 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-12%] left-[-12%] h-[28vh] w-[28vw] rounded-full bg-amber-100/70 blur-[110px]" />

      <main className="relative z-10 w-full max-w-md">
        <div className="mb-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-container text-white shadow-[0_16px_30px_rgba(15,23,42,0.16)]">
            <Heart className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-on-surface">CausaHub</h1>
          <p className="mt-2 text-sm font-medium text-on-surface-variant">
            O sistema operacional para impacto social.
          </p>
        </div>

        <div className="ambient-shadow rounded-[1.75rem] bg-surface-lowest p-8 md:p-10">
          <div className="mb-8">
            <h2 className="text-2xl font-bold">Welcome back</h2>
            <p className="mt-2 text-sm text-on-surface-variant">
              Entre com sua conta para acessar o ERP conectado ao backend real.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <FormField label="Email address" htmlFor="email">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
                <Input
                  id="email"
                  type="email"
                  className="pl-11"
                  placeholder="nome@organizacao.org"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            </FormField>

            <FormField label="Password" htmlFor="password">
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
                <Input
                  id="password"
                  type="password"
                  className="pl-11"
                  placeholder="********"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>
            </FormField>

            {error ? (
              <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
                {error}
              </div>
            ) : null}

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Entrando...
                </>
              ) : (
                'Entrar no dashboard'
              )}
            </Button>
          </form>
        </div>

        <p className="mt-8 text-center text-sm text-on-surface-variant">
          Ainda nao tem conta?{' '}
          <Link href="/register" className="font-bold text-secondary hover:underline">
            Registrar organizacao
          </Link>
        </p>
      </main>
    </div>
  );
}
