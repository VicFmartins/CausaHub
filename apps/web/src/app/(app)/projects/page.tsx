'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowUpRight, Edit3, FolderOpen, Plus, Search, Trash2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Organization, PaginatedResponse, Project } from '@causahub/shared-types';
import { ProjectFormDialog } from '@/components/features/projects/project-form-dialog';
import { ProjectStatusBadge } from '@/components/features/projects/project-status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DataTable } from '@/components/shared/data-table';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { PageHeader } from '@/components/layout/page-header';
import { SectionCard } from '@/components/shared/section-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, getApiErrorMessage } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useOrganizationStore } from '@/store/organization.store';

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const activeOrganizationId = useOrganizationStore((state) => state.activeOrganizationId);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  const organizationsQuery = useQuery({
    queryKey: ['organizations', 'projects'],
    queryFn: () =>
      api.get<Organization[]>('/organizations').then((response) => response.data),
  });

  const projectsQuery = useQuery({
    queryKey: ['projects', page, search, activeOrganizationId],
    queryFn: () =>
      api
        .get<PaginatedResponse<Project>>('/projects', {
          params: {
            page,
            limit: 20,
            search: search || undefined,
            organizationId: activeOrganizationId || undefined,
          },
        })
        .then((response) => response.data),
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (projectId: string) => api.delete(`/projects/${projectId}`),
    onSuccess: async () => {
      toast.success('Projeto removido', 'O projeto foi excluido com confirmacao.');
      setProjectToDelete(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
    onError: (mutationError) => {
      toast.error(
        'Falha ao remover projeto',
        getApiErrorMessage(mutationError, 'Nao foi possivel remover o projeto agora.'),
      );
    },
  });

  const currentOrganization =
    organizationsQuery.data?.find((organization) => organization.id === activeOrganizationId) ??
    null;

  const projects = useMemo(() => projectsQuery.data?.data ?? [], [projectsQuery.data?.data]);
  const totalBudget = useMemo(
    () => projects.reduce((sum, project) => sum + (project.budget ?? 0), 0),
    [projects],
  );

  const columns = [
    {
      key: 'title',
      header: 'Projeto',
      render: (row: Project) => (
        <div>
          <p className="font-semibold text-on-surface">{row.title}</p>
          <p className="mt-1 line-clamp-1 text-xs text-on-surface-variant">
            {row.description || 'Projeto sem descricao operacional'}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row: Project) => <ProjectStatusBadge status={row.status} />,
    },
    {
      key: 'amountRaised',
      header: 'Captado',
      render: (row: Project) => (
        <span className="tabular-nums font-semibold text-secondary">
          {formatCurrency(row.amountRaised)}
        </span>
      ),
    },
    {
      key: 'budget',
      header: 'Budget',
      render: (row: Project) => (row.budget ? formatCurrency(row.budget) : '-'),
    },
    {
      key: 'startDate',
      header: 'Inicio',
      render: (row: Project) => (row.startDate ? formatDate(row.startDate) : '-'),
    },
    {
      key: 'actions',
      header: 'Acoes',
      className: 'w-[220px]',
      render: (row: Project) => (
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/projects/${row.id}`}>
              <ArrowUpRight className="h-4 w-4" />
              Ver detalhe
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditingProject(row);
              setProjectDialogOpen(true);
            }}
          >
            <Edit3 className="h-4 w-4" />
            Editar
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-700 hover:bg-red-50 hover:text-red-700"
            onClick={() => setProjectToDelete(row)}
          >
            <Trash2 className="h-4 w-4" />
            Excluir
          </Button>
        </div>
      ),
    },
  ];

  if (!activeOrganizationId && !organizationsQuery.isLoading) {
    return (
      <div className="space-y-8">
        <PageHeader
          eyebrow="Portfolio"
          title="Projetos dependem de um workspace ativo"
          description="Selecione uma organizacao para listar e criar projetos com isolamento correto por tenant."
        />
        <EmptyState
          icon={FolderOpen}
          title="Nenhuma organizacao ativa"
          description="Abra a area de organizations, escolha o tenant correto e volte para operar o portfolio."
          actionLabel="Ir para organizations"
          onAction={() => {
            window.location.href = '/organizations';
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Portfolio management"
        title="Projetos"
        description={
          currentOrganization
            ? `Gestao operacional dos projetos de ${currentOrganization.name}.`
            : 'Gestao operacional dos projetos do tenant selecionado.'
        }
        action={
          <Button
            onClick={() => {
              setEditingProject(null);
              setProjectDialogOpen(true);
            }}
            disabled={!activeOrganizationId}
          >
            <Plus className="h-4 w-4" />
            Novo projeto
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <SectionCard title="Projetos nesta pagina">
          <p className="text-3xl font-extrabold tabular-nums">{projects.length}</p>
        </SectionCard>
        <SectionCard title="Ativos">
          <p className="text-3xl font-extrabold tabular-nums">
            {projects.filter((project) => project.status === 'ACTIVE').length}
          </p>
        </SectionCard>
        <SectionCard title="Budget agregado">
          <p className="text-3xl font-extrabold tabular-nums">{formatCurrency(totalBudget)}</p>
        </SectionCard>
      </div>

      <SectionCard
        title="Portfolio ativo"
        description="Busca real por titulo, leitura tabular e acoes completas de produto."
        action={
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <Input
              className="pl-11"
              placeholder="Buscar projetos..."
              value={search}
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
            />
          </div>
        }
      >
        {projectsQuery.isError ? (
          <ErrorState description="Nao foi possivel carregar os projetos. Verifique sua sessao e o tenant ativo." />
        ) : (
          <DataTable
            columns={columns}
            data={projects}
            keyField="id"
            page={page}
            totalPages={projectsQuery.data?.totalPages ?? 1}
            onPageChange={setPage}
            isLoading={projectsQuery.isLoading}
            emptyMessage="Nenhum projeto encontrado para este workspace."
          />
        )}
      </SectionCard>

      {activeOrganizationId ? (
        <ProjectFormDialog
          open={projectDialogOpen}
          onOpenChange={setProjectDialogOpen}
          organizationId={activeOrganizationId}
          project={editingProject}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(projectToDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setProjectToDelete(null);
          }
        }}
        title="Excluir projeto"
        description={`Deseja excluir o projeto "${projectToDelete?.title ?? ''}"? Esta acao exige confirmacao e remove o item da operacao ativa.`}
        confirmLabel="Excluir projeto"
        onConfirm={async () => {
          if (!projectToDelete) {
            return;
          }
          await deleteProjectMutation.mutateAsync(projectToDelete.id);
        }}
        loading={deleteProjectMutation.isPending}
      />
    </div>
  );
}
