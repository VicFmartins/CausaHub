'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthResponse, CreateOrganizationInput, Organization, RegisterInput } from '@causahub/shared-types';
import { ArrowRight, Loader2, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/shared/form-field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api, getApiErrorMessage, getStoredAccessToken } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { useOrganizationStore } from '@/store/organization.store';

export default function RegisterPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const setActiveOrganizationId = useOrganizationStore(
    (state) => state.setActiveOrganizationId,
  );
  const [account, setAccount] = useState<RegisterInput>({
    name: '',
    email: '',
    password: '',
  });
  const [organization, setOrganization] = useState<CreateOrganizationInput>({
    name: '',
    email: '',
    description: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!getStoredAccessToken()) {
      return;
    }

    router.replace('/dashboard');
  }, [router]);

  const progress = useMemo(() => {
    const completedFields = [
      account.name,
      account.email,
      account.password,
      organization.name,
    ].filter((value) => value.trim()).length;

    return `${Math.max((completedFields / 4) * 100, 25)}%`;
  }, [account.email, account.name, account.password, organization.name]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const registerResponse = await api.post<AuthResponse>('/auth/register', account);
      login(registerResponse.data.user, registerResponse.data.tokens);

      const organizationResponse = await api.post<Organization>('/organizations', {
        ...organization,
        name: organization.name.trim(),
        email: organization.email?.trim() || undefined,
        description: organization.description?.trim() || undefined,
      });

      setActiveOrganizationId(organizationResponse.data.id);
      router.push('/dashboard');
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'Nao foi possivel concluir o cadastro agora. Revise os dados e tente novamente.',
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface md:flex-row">
      <section className="relative hidden overflow-hidden bg-primary-container px-12 py-16 text-white md:flex md:w-[40%] md:flex-col md:justify-between">
        <div className="absolute inset-0 opacity-25">
          <div className="absolute left-[-10%] top-[-10%] h-[22rem] w-[22rem] rounded-full bg-blue-500 blur-[110px]" />
          <div className="absolute bottom-[-12%] right-[-8%] h-[20rem] w-[20rem] rounded-full bg-blue-300 blur-[110px]" />
        </div>

        <div className="relative z-10">
          <div className="text-2xl font-black tracking-tight">CausaHub</div>
          <h1 className="mt-16 max-w-md text-5xl font-extrabold leading-tight tracking-tight text-white">
            Empower your impact with digital precision.
          </h1>
          <p className="mt-6 max-w-sm text-lg leading-8 text-slate-300">
            Crie sua conta e a primeira organizacao em um fluxo unico, pronto para onboarding real do ERP.
          </p>
        </div>

        <div className="relative z-10 rounded-[1.5rem] bg-white/10 px-5 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
              <ShieldCheck className="h-5 w-5 text-blue-200" />
            </div>
            <div>
              <p className="font-semibold text-white">Cadastro guiado</p>
              <p className="text-sm text-slate-300">Conta, tenant inicial e escopo pronto para uso.</p>
            </div>
          </div>
        </div>
      </section>

      <main className="flex flex-1 items-center justify-center px-6 py-12 md:px-12 lg:px-24">
        <div className="w-full max-w-[560px]">
          <div className="mb-10">
            <h2 className="text-3xl font-bold tracking-tight">Create your account</h2>
            <p className="mt-2 text-sm text-on-surface-variant">
              Cadastro da conta e da primeira organizacao em um unico passo.
            </p>
            <div className="mt-6 h-1 overflow-hidden rounded-full bg-surface-high">
              <div className="h-full rounded-full bg-secondary transition-all" style={{ width: progress }} />
            </div>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Nome completo" htmlFor="register-name" className="sm:col-span-2">
                <Input
                  id="register-name"
                  value={account.name}
                  onChange={(event) =>
                    setAccount((current) => ({ ...current, name: event.target.value }))
                  }
                  placeholder="Maria Silva"
                  required
                />
              </FormField>

              <FormField
                label="E-mail profissional"
                htmlFor="register-email"
                hint="Use o e-mail institucional para acelerar o onboarding."
                className="sm:col-span-2"
              >
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
                  <Input
                    id="register-email"
                    type="email"
                    className="pl-11"
                    value={account.email}
                    onChange={(event) =>
                      setAccount((current) => ({ ...current, email: event.target.value }))
                    }
                    placeholder="maria@organizacao.org"
                    required
                  />
                </div>
              </FormField>

              <FormField
                label="Senha"
                htmlFor="register-password"
                hint="Minimo de 8 caracteres."
                className="sm:col-span-2"
              >
                <Input
                  id="register-password"
                  type="password"
                  value={account.password}
                  onChange={(event) =>
                    setAccount((current) => ({ ...current, password: event.target.value }))
                  }
                  placeholder="********"
                  minLength={8}
                  required
                />
              </FormField>
            </div>

            <div className="rounded-[1.5rem] bg-surface-low p-5">
              <p className="text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-on-surface-variant">
                Organizacao inicial
              </p>
              <div className="mt-4 grid gap-4">
                <FormField label="Nome da organizacao" htmlFor="organization-name">
                  <Input
                    id="organization-name"
                    value={organization.name}
                    onChange={(event) =>
                      setOrganization((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    placeholder="Instituto CausaHub"
                    required
                  />
                </FormField>

                <FormField label="E-mail de contato" htmlFor="organization-email">
                  <Input
                    id="organization-email"
                    type="email"
                    value={organization.email ?? ''}
                    onChange={(event) =>
                      setOrganization((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                    placeholder="contato@ong.org"
                  />
                </FormField>

                <FormField
                  label="Descricao"
                  htmlFor="organization-description"
                  hint="Esse texto ajuda a contextualizar o dashboard e o Edital AI."
                >
                  <Textarea
                    id="organization-description"
                    value={organization.description ?? ''}
                    onChange={(event) =>
                      setOrganization((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    placeholder="Explique o foco da ONG, territorio e publico atendido."
                  />
                </FormField>
              </div>
            </div>

            {error ? (
              <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
                {error}
              </div>
            ) : null}

            <div className="flex flex-col gap-4">
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={loading || !organization.name.trim()}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Criando conta...
                  </>
                ) : (
                  <>
                    Continuar para o dashboard
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </form>

          <footer className="mt-8 border-t border-outline-variant/10 pt-8 text-center">
            <p className="text-sm text-on-surface-variant">
              Ja possui uma conta?{' '}
              <Link href="/login" className="font-bold text-secondary hover:underline">
                Entrar
              </Link>
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}
