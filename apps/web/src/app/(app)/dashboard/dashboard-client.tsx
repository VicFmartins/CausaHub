'use client';

import Link from 'next/link';
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  BrainCircuit,
  FolderOpen,
  HandHeart,
  Landmark,
  Lightbulb,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import {
  AiLogSummary,
  Donation,
  DonationSummary,
  Donor,
  Organization,
  PaginatedResponse,
  Project,
} from '@causahub/shared-types';
import { ProjectStatusBadge } from '@/components/features/projects/project-status-badge';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { SectionCard } from '@/components/shared/section-card';
import { StatCard } from '@/components/shared/stat-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useOrganizationStore } from '@/store/organization.store';

// ─── Monthly bar chart ────────────────────────────────────────────────────────

function MonthBars({ summary }: { summary: DonationSummary | undefined }) {
  const points = summary?.byMonth.slice(-6) ?? [];

  if (!points.length) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl bg-surface-low text-sm text-on-surface-variant">
        Ainda não há dados suficientes para a curva de arrecadação.
      </div>
    );
  }

  const max = Math.max(...points.map((item) => item.total), 1);

  return (
    <div className="flex h-64 items-end gap-3">
      {points.map((point) => {
        const height = Math.max((point.total / max) * 100, 8);
        const label = new Intl.DateTimeFormat('pt-BR', {
          month: 'short',
        }).format(new Date(`${point.month}-01T00:00:00`));

        return (
          <div key={point.month} className="group flex flex-1 flex-col items-center gap-3">
            <span className="text-xs font-semibold text-on-surface-variant opacity-0 transition-opacity group-hover:opacity-100">
              {formatCurrency(point.total)}
            </span>
            <div className="flex h-52 w-full items-end rounded-t-2xl bg-surface-low px-1.5">
              <div
                className="w-full rounded-t-xl bg-secondary transition-all duration-500 group-hover:opacity-80"
                style={{ height: `${height}%` }}
              />
            </div>
            <span className="text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-on-surface-variant/70">
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Rule-based insight block ─────────────────────────────────────────────────

type InsightVariant = 'info' | 'success' | 'warning';

interface Insight {
  variant: InsightVariant;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}

const INSIGHT_STYLES: Record<
  InsightVariant,
  { container: string; icon: string; title: string; description: string; IconComponent: React.FC<{ className?: string }> }
> = {
  info: {
    container: 'bg-blue-50 border border-blue-100',
    icon: 'text-blue-500',
    title: 'text-blue-900',
    description: 'text-blue-700',
    IconComponent: Lightbulb,
  },
  success: {
    container: 'bg-emerald-50 border border-emerald-100',
    icon: 'text-emerald-500',
    title: 'text-emerald-900',
    description: 'text-emerald-700',
    IconComponent: TrendingUp,
  },
  warning: {
    container: 'bg-amber-50 border border-amber-100',
    icon: 'text-amber-500',
    title: 'text-amber-900',
    description: 'text-amber-700',
    IconComponent: AlertCircle,
  },
};

function InsightBlock({ insight }: { insight: Insight }) {
  const styles = INSIGHT_STYLES[insight.variant];
  const { IconComponent } = styles;

  return (
    <div
      className={`flex items-start gap-4 rounded-2xl px-5 py-4 ${styles.container}`}
    >
      <IconComponent className={`mt-0.5 h-5 w-5 shrink-0 ${styles.icon}`} />
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-semibold ${styles.title}`}>{insight.title}</p>
        <p className={`mt-0.5 text-sm leading-relaxed ${styles.description}`}>
          {insight.description}
        </p>
      </div>
      {insight.actionLabel && insight.actionHref ? (
        <Button asChild size="sm" variant="outline" className="shrink-0">
          <Link href={insight.actionHref}>{insight.actionLabel}</Link>
        </Button>
      ) : null}
    </div>
  );
}

function deriveInsight(params: {
  totalProjects: number;
  activeProjects: number;
  totalDonors: number;
  totalDonated: number;
  byMonth: Array<{ month: string; total: number; count: number }>;
}): Insight | null {
  const { totalProjects, activeProjects, totalDonors, totalDonated, byMonth } = params;
  const lastTwo = byMonth.slice(-2);

  if (totalProjects === 0) {
    return {
      variant: 'info',
      title: 'Comece criando um projeto',
      description:
        'Projetos são o núcleo da operação. Crie o primeiro para ativar o painel de arrecadação e vincular doações.',
      actionLabel: 'Criar projeto',
      actionHref: '/projects',
    };
  }

  if (totalDonors === 0) {
    return {
      variant: 'info',
      title: 'CRM de doadores vazio',
      description:
        'Cadastre os primeiros doadores para acompanhar o relacionamento e o histórico de captação.',
      actionLabel: 'Cadastrar doadores',
      actionHref: '/donors',
    };
  }

  if (activeProjects === 0) {
    return {
      variant: 'warning',
      title: 'Nenhum projeto ativo no momento',
      description:
        'Todos os projetos estão concluídos ou cancelados. Abra um novo ciclo ou reative um projeto para continuar captando.',
      actionLabel: 'Ver projetos',
      actionHref: '/projects',
    };
  }

  if (lastTwo.length === 2 && lastTwo[0].total > 0) {
    if (lastTwo[1].total > lastTwo[0].total) {
      const pct = Math.round(((lastTwo[1].total - lastTwo[0].total) / lastTwo[0].total) * 100);
      return {
        variant: 'success',
        title: `Arrecadação cresceu ${pct}% este mês`,
        description: `A captação subiu de ${formatCurrency(lastTwo[0].total)} para ${formatCurrency(lastTwo[1].total)} em relação ao mês anterior. Ótimo ritmo!`,
      };
    }

    if (lastTwo[1].total < lastTwo[0].total) {
      const pct = Math.round(
        ((lastTwo[0].total - lastTwo[1].total) / lastTwo[0].total) * 100,
      );
      return {
        variant: 'warning',
        title: `Arrecadação caiu ${pct}% este mês`,
        description:
          'A captação recuou em relação ao mês anterior. Considere analisar novos editais ou mobilizar campanhas.',
        actionLabel: 'Analisar editais',
        actionHref: '/edital-ai',
      };
    }
  }

  if (totalDonated > 0 && activeProjects > 0) {
    return {
      variant: 'success',
      title: `${activeProjects} projeto${activeProjects > 1 ? 's' : ''} em andamento`,
      description: `Com ${formatCurrency(totalDonated)} captados e ${totalDonors} doador${totalDonors !== 1 ? 'es' : ''} cadastrado${totalDonors !== 1 ? 's' : ''}, a operação está em pleno ritmo.`,
    };
  }

  return null;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function DashboardClient() {
  const activeOrganizationId = useOrganizationStore((state) => state.activeOrganizationId);

  const organizationsQuery = useQuery({
    queryKey: ['organizations', 'dashboard'],
    queryFn: () =>
      api.get<Organization[]>('/organizations').then((response) => response.data),
  });

  const projectsQuery = useQuery({
    queryKey: ['dashboard', 'projects', activeOrganizationId],
    queryFn: () =>
      api
        .get<PaginatedResponse<Project>>('/projects', {
          params: {
            page: 1,
            limit: 6,
            organizationId: activeOrganizationId || undefined,
          },
        })
        .then((response) => response.data),
  });

  const donorsQuery = useQuery({
    queryKey: ['dashboard', 'donors', activeOrganizationId],
    queryFn: () =>
      api
        .get<PaginatedResponse<Donor>>('/donors', {
          params: { page: 1, limit: 1, organizationId: activeOrganizationId || undefined },
        })
        .then((response) => response.data),
  });

  const donationsSummaryQuery = useQuery({
    queryKey: ['dashboard', 'donations-summary', activeOrganizationId],
    queryFn: () =>
      api
        .get<DonationSummary>('/donations/summary', {
          params: { organizationId: activeOrganizationId || undefined },
        })
        .then((response) => response.data),
  });

  const recentDonationsQuery = useQuery({
    queryKey: ['dashboard', 'recent-donations', activeOrganizationId],
    queryFn: () =>
      api
        .get<PaginatedResponse<Donation>>('/donations', {
          params: {
            page: 1,
            limit: 5,
            organizationId: activeOrganizationId || undefined,
          },
        })
        .then((response) => response.data),
  });

  const aiSummaryQuery = useQuery({
    queryKey: ['dashboard', 'ai-summary'],
    queryFn: () =>
      api.get<AiLogSummary>('/ai/logs/summary').then((response) => response.data),
  });

  const hasError =
    organizationsQuery.isError ||
    projectsQuery.isError ||
    donationsSummaryQuery.isError ||
    recentDonationsQuery.isError;

  const organizations = organizationsQuery.data ?? [];
  const projects = projectsQuery.data?.data ?? [];
  const activeProjects = projects.filter((project) => project.status === 'ACTIVE').length;
  const totalDonated = donationsSummaryQuery.data?.totalAmount ?? 0;
  const recentDonations = recentDonationsQuery.data?.data ?? [];
  const totalDonors = donorsQuery.data?.total ?? 0;
  const byMonth = donationsSummaryQuery.data?.byMonth ?? [];

  if (!organizationsQuery.isLoading && organizations.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeader
          eyebrow="Getting started"
          title="Seu workspace está pronto para nascer"
          description="Crie a primeira organização para ativar projetos, doadores, editais e visão operacional."
        />
        <EmptyState
          icon={Landmark}
          title="Nenhuma organização encontrada"
          description="O CausaHub trabalha com contexto multi-tenant. Comece criando a organização principal da ONG para liberar o restante do sistema."
          actionLabel="Criar organização"
          onAction={() => {
            window.location.href = '/organizations';
          }}
        />
      </div>
    );
  }

  const insight = deriveInsight({
    totalProjects: projectsQuery.data?.total ?? 0,
    activeProjects,
    totalDonors,
    totalDonated,
    byMonth,
  });

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Operational overview"
        title="NGO performance dashboard"
        description="Leitura executiva do tenant ativo — arrecadação, projetos, doadores e sinal da camada de IA."
        action={
          <Button asChild variant="secondary">
            <Link href="/projects">
              <ArrowUpRight className="h-4 w-4" />
              Abrir portfólio
            </Link>
          </Button>
        }
      />

      {hasError ? (
        <ErrorState description="Não foi possível carregar todos os indicadores. Revise a API e tente novamente." />
      ) : null}

      {/* KPIs */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Projetos ativos"
          value={projectsQuery.isLoading ? '...' : activeProjects}
          description="no tenant selecionado"
          icon={FolderOpen}
        />
        <StatCard
          title="Arrecadação total"
          value={donationsSummaryQuery.isLoading ? '...' : formatCurrency(totalDonated)}
          description={`${donationsSummaryQuery.data?.totalCount ?? 0} doações registradas`}
          icon={HandHeart}
        />
        <StatCard
          title="Doadores"
          value={donorsQuery.isLoading ? '...' : totalDonors}
          description="no CRM da organização"
          icon={Users}
        />
        <StatCard
          title="Tickets de IA"
          value={aiSummaryQuery.isLoading ? '...' : (aiSummaryQuery.data?.totalCalls ?? 0)}
          description={
            aiSummaryQuery.data
              ? `${aiSummaryQuery.data.successfulCalls} com sucesso hoje`
              : 'chamadas hoje'
          }
          icon={BrainCircuit}
        />
      </div>

      {/* Insight block — only shown when there's something meaningful to say */}
      {!projectsQuery.isLoading && !donorsQuery.isLoading && !donationsSummaryQuery.isLoading && insight ? (
        <InsightBlock insight={insight} />
      ) : null}

      {/* Charts + feed */}
      <div className="grid gap-8 xl:grid-cols-[1.7fr_1fr]">
        <SectionCard
          title="Donation growth"
          description="Leitura mensal da arrecadação, sem mock e filtrada pelo tenant ativo."
        >
          {donationsSummaryQuery.isLoading ? (
            <Skeleton className="h-72 w-full rounded-[1.5rem]" />
          ) : (
            <MonthBars summary={donationsSummaryQuery.data} />
          )}
        </SectionCard>

        <SectionCard
          title="Live feed"
          description="Últimas doações registradas no workspace."
        >
          <div className="space-y-3">
            {recentDonationsQuery.isLoading ? (
              <>
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </>
            ) : recentDonations.length === 0 ? (
              <div className="rounded-2xl bg-surface-low px-4 py-6 text-sm text-on-surface-variant">
                Ainda não há atividade recente para exibir.
              </div>
            ) : (
              recentDonations.map((donation) => (
                <div
                  key={donation.id}
                  className="rounded-2xl bg-surface-low px-4 py-3.5 transition-colors hover:bg-surface-high/60"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-on-surface">
                        {donation.donor?.name ?? 'Doador'}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-on-surface-variant">
                        {donation.project?.title
                          ? `→ ${donation.project.title}`
                          : 'Doação sem projeto vinculado'}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-secondary">
                        {formatCurrency(donation.amount)}
                      </p>
                      <p className="mt-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-on-surface-variant">
                        {formatDate(donation.date)}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </SectionCard>
      </div>

      {/* Priority projects table */}
      <SectionCard
        title="Priority projects"
        description="Projetos mais recentes do workspace, com status e progresso financeiro."
        action={
          <Button asChild size="sm" variant="outline">
            <Link href="/projects">
              <BarChart3 className="h-4 w-4" />
              Ver todos
            </Link>
          </Button>
        }
      >
        {projectsQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : projects.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="Nenhum projeto cadastrado"
            description="Crie o primeiro projeto para acompanhar o progresso financeiro aqui."
            actionLabel="Criar projeto"
            onAction={() => {
              window.location.href = '/projects';
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead className="bg-surface-high/60 text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-on-surface-variant">
                <tr>
                  <th className="rounded-l-2xl px-5 py-4">Projeto</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Captado</th>
                  <th className="px-5 py-4">Budget</th>
                  <th className="rounded-r-2xl px-5 py-4">Início</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => {
                  const progress =
                    project.budget && project.budget > 0
                      ? Math.min((project.amountRaised / project.budget) * 100, 100)
                      : null;

                  return (
                    <tr
                      key={project.id}
                      className="border-t border-outline-variant/10 transition-colors hover:bg-surface-low/50"
                    >
                      <td className="px-5 py-4">
                        <Link
                          href={`/projects/${project.id}`}
                          className="group block"
                        >
                          <p className="font-semibold text-on-surface group-hover:text-secondary transition-colors">
                            {project.title}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-on-surface-variant">
                            {project.description || 'Sem descrição operacional'}
                          </p>
                        </Link>
                      </td>
                      <td className="px-5 py-4">
                        <ProjectStatusBadge status={project.status} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="space-y-2">
                          <p className="tabular-nums font-semibold text-on-surface">
                            {formatCurrency(project.amountRaised)}
                          </p>
                          {progress !== null ? (
                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-high">
                              <div
                                className="h-full rounded-full bg-secondary transition-all duration-500"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-5 py-4 tabular-nums text-sm text-on-surface-variant">
                        {project.budget ? formatCurrency(project.budget) : '—'}
                      </td>
                      <td className="px-5 py-4 text-sm text-on-surface-variant">
                        {project.startDate ? formatDate(project.startDate) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
