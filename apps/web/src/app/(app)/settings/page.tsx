'use client';

import { ShieldCheck, Sparkles, UserCircle2, Workflow } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Organization } from '@causahub/shared-types';
import { PageHeader } from '@/components/layout/page-header';
import { SectionCard } from '@/components/shared/section-card';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { useOrganizationStore } from '@/store/organization.store';

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user);
  const activeOrganizationId = useOrganizationStore((state) => state.activeOrganizationId);

  const organizationsQuery = useQuery({
    queryKey: ['organizations', 'settings'],
    queryFn: () =>
      api.get<Organization[]>('/organizations').then((response) => response.data),
  });

  const activeOrganization =
    organizationsQuery.data?.find((organization) => organization.id === activeOrganizationId) ??
    organizationsQuery.data?.[0] ??
    null;

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Platform preferences"
        title="Settings"
        description="Resumo da sessao, do tenant ativo e das garantias tecnicas que sustentam o produto real."
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard title="Perfil da sessao" description="Dados retornados pelo backend autenticado.">
          <div className="space-y-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-low text-secondary">
              <UserCircle2 className="h-7 w-7" />
            </div>
            <div className="space-y-2 text-sm">
              <p>
                <span className="font-semibold text-on-surface">Nome:</span> {user?.name ?? 'Nao identificado'}
              </p>
              <p>
                <span className="font-semibold text-on-surface">E-mail:</span> {user?.email ?? 'Nao identificado'}
              </p>
              <p>
                <span className="font-semibold text-on-surface">Role global:</span> {user?.role ?? 'Nao identificado'}
              </p>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Tenant ativo" description="Contexto usado por dashboard, projetos, doadores e doacoes.">
          <div className="space-y-3 text-sm">
            <p className="font-semibold text-on-surface">
              {activeOrganization?.name ?? 'Nenhuma organizacao selecionada'}
            </p>
            <p className="text-on-surface-variant">
              {activeOrganization?.description || 'Selecione uma organizacao para isolar os dados do workspace.'}
            </p>
            <p className="text-on-surface-variant">
              {activeOrganization ? `${activeOrganization.memberCount} membros visiveis` : 'Sem tenant ativo'}
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Arquitetura em uso" description="Stack e guardrails da interface atual.">
          <div className="space-y-3 text-sm text-on-surface-variant">
            <div className="flex items-center gap-3 rounded-2xl bg-surface-low px-4 py-3">
              <ShieldCheck className="h-4 w-4 text-secondary" />
              JWT, auth guard e backend como fonte de verdade
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-surface-low px-4 py-3">
              <Workflow className="h-4 w-4 text-secondary" />
              Multi-tenant por `organizationId` com seletor global
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-surface-low px-4 py-3">
              <Sparkles className="h-4 w-4 text-secondary" />
              IA via NestJS, sem acesso direto do browser ao provedor
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
