'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Edit3,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Donation,
  OrganizationMember,
  PaginatedResponse,
  Project,
  ProjectDetail,
  ProjectMember,
  ProjectMemberRole,
  ProjectStatus,
} from '@causahub/shared-types';
import { ProjectFormDialog } from '@/components/features/projects/project-form-dialog';
import { ProjectStatusBadge } from '@/components/features/projects/project-status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { FormField } from '@/components/shared/form-field';
import { PageHeader } from '@/components/layout/page-header';
import { SectionCard } from '@/components/shared/section-card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, getApiErrorMessage } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const projectId = params.id;
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberUserId, setMemberUserId] = useState('');
  const [memberRole, setMemberRole] = useState<ProjectMemberRole>(ProjectMemberRole.VOLUNTEER);
  const [memberError, setMemberError] = useState('');
  const [memberToRemove, setMemberToRemove] = useState<ProjectMember | null>(null);

  const projectQuery = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => api.get<ProjectDetail>(`/projects/${projectId}`).then((response) => response.data),
    enabled: Boolean(projectId),
  });

  const membersQuery = useQuery({
    queryKey: ['project-members', projectId],
    queryFn: () =>
      api.get<ProjectMember[]>(`/projects/${projectId}/members`).then((response) => response.data),
    enabled: Boolean(projectId),
  });

  const donationsQuery = useQuery({
    queryKey: ['project-donations', projectId, projectQuery.data?.organizationId],
    queryFn: () =>
      api
        .get<PaginatedResponse<Donation>>('/donations', {
          params: {
            projectId,
            organizationId: projectQuery.data?.organizationId,
            limit: 10,
            page: 1,
          },
        })
        .then((response) => response.data),
    enabled: Boolean(projectId && projectQuery.data?.organizationId),
  });

  const organizationMembersQuery = useQuery({
    queryKey: ['organization-members', projectQuery.data?.organizationId, 'project-detail'],
    queryFn: () =>
      api
        .get<OrganizationMember[]>(
          `/organizations/${projectQuery.data?.organizationId}/members`,
        )
        .then((response) => response.data),
    enabled: Boolean(projectQuery.data?.organizationId),
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: ProjectStatus) =>
      api.patch<Project>(`/projects/${projectId}`, { status }).then((response) => response.data),
    onSuccess: async () => {
      toast.success('Status atualizado', 'O projeto foi atualizado com sucesso.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['project', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });

  const addMemberMutation = useMutation({
    mutationFn: () =>
      api
        .post<ProjectMember>(`/projects/${projectId}/members`, {
          userId: memberUserId,
          role: memberRole,
        })
        .then((response) => response.data),
    onSuccess: async () => {
      toast.success('Membro adicionado', 'O participante foi vinculado ao projeto.');
      setAddMemberOpen(false);
      setMemberUserId('');
      setMemberRole(ProjectMemberRole.VOLUNTEER);
      setMemberError('');
      await queryClient.invalidateQueries({ queryKey: ['project-members', projectId] });
    },
    onError: (mutationError) => {
      setMemberError(
        getApiErrorMessage(
          mutationError,
          'Nao foi possivel adicionar o membro ao projeto.',
        ),
      );
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) => api.delete(`/projects/${projectId}/members/${userId}`),
    onSuccess: async () => {
      toast.success('Membro removido', 'O participante foi removido do projeto.');
      setMemberToRemove(null);
      await queryClient.invalidateQueries({ queryKey: ['project-members', projectId] });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: () => api.delete(`/projects/${projectId}`),
    onSuccess: async () => {
      toast.success('Projeto removido', 'O projeto foi excluido com confirmacao.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      router.push('/projects');
    },
  });

  const project = projectQuery.data;
  const projectMembers = useMemo(
    () => membersQuery.data ?? [],
    [membersQuery.data],
  );
  const availableMembers = useMemo(() => {
    const currentIds = new Set(projectMembers.map((member) => member.userId));
    return (organizationMembersQuery.data ?? []).filter((member) => !currentIds.has(member.userId));
  }, [organizationMembersQuery.data, projectMembers]);

  if (projectQuery.isLoading) {
    return <div className="space-y-4"><div className="skeleton h-28 w-full" /><div className="skeleton h-64 w-full" /></div>;
  }

  if (projectQuery.isError || !project) {
    return (
      <ErrorState
        title="Projeto nao encontrado"
        description="Nao foi possivel carregar os detalhes deste projeto."
        actionLabel="Voltar para projetos"
        onAction={() => router.push('/projects')}
      />
    );
  }

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Project detail"
        title={project.title}
        description={project.description || 'Projeto sem descricao operacional detalhada.'}
        action={
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link href="/projects">
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Link>
            </Button>
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Edit3 className="h-4 w-4" />
              Editar
            </Button>
            <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" />
              Excluir
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <SectionCard title="Status">
          <ProjectStatusBadge status={project.status} />
        </SectionCard>
        <SectionCard title="Budget">
          <p className="text-3xl font-extrabold tabular-nums">
            {project.budget ? formatCurrency(project.budget) : '-'}
          </p>
        </SectionCard>
        <SectionCard title="Captado">
          <p className="text-3xl font-extrabold tabular-nums text-secondary">
            {formatCurrency(project.amountRaised)}
          </p>
        </SectionCard>
        <SectionCard title="Periodo">
          <p className="text-sm text-on-surface-variant">
            {project.startDate ? formatDate(project.startDate) : '-'} ate{' '}
            {project.endDate ? formatDate(project.endDate) : '-'}
          </p>
        </SectionCard>
      </div>

      <SectionCard title="Atualizar status" description="Ajuste rapido do ciclo de vida do projeto.">
        <div className="flex flex-wrap gap-3">
          {Object.values(ProjectStatus).map((status) => (
            <Button
              key={status}
              variant={project.status === status ? 'default' : 'outline'}
              size="sm"
              onClick={() => updateStatusMutation.mutate(status)}
              disabled={updateStatusMutation.isPending}
            >
              {status}
            </Button>
          ))}
        </div>
      </SectionCard>

      <div className="grid gap-8 xl:grid-cols-[1.1fr_1fr]">
        <SectionCard
          title="Membros do projeto"
          description="Coordene acesso operacional e papéis dentro do projeto."
          action={
            <Button size="sm" variant="secondary" onClick={() => setAddMemberOpen(true)}>
              <UserPlus className="h-4 w-4" />
              Adicionar membro
            </Button>
          }
        >
          {!projectMembers.length ? (
            <EmptyState
              icon={Users}
              title="Sem membros adicionais"
              description="Inclua pessoas da organizacao para colaborar neste projeto."
              actionLabel="Adicionar membro"
              onAction={() => setAddMemberOpen(true)}
            />
          ) : (
            <div className="space-y-3">
              {projectMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-col gap-3 rounded-2xl bg-surface-low px-4 py-4 md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <p className="font-semibold text-on-surface">{member.user?.name ?? member.userId}</p>
                    <p className="text-sm text-on-surface-variant">{member.user?.email ?? ''}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-surface-high px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-on-surface-variant">
                      {member.role}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-700 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setMemberToRemove(member)}
                    >
                      <Trash2 className="h-4 w-4" />
                      Remover
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Doacoes relacionadas" description="Ultimas movimentacoes financeiras vinculadas a este projeto.">
          {donationsQuery.isError ? (
            <ErrorState description="Nao foi possivel carregar as doacoes relacionadas." />
          ) : !donationsQuery.data?.data.length ? (
            <EmptyState
              icon={Plus}
              title="Sem doacoes vinculadas"
              description="As movimentacoes financeiras relacionadas a este projeto ainda nao apareceram."
            />
          ) : (
            <div className="space-y-3">
              {donationsQuery.data.data.map((donation) => (
                <div key={donation.id} className="rounded-2xl bg-surface-low px-4 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-on-surface">{donation.donor?.name ?? 'Doador'}</p>
                      <p className="mt-1 text-sm text-on-surface-variant">
                        {donation.notes || `Metodo: ${donation.method}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-secondary">{formatCurrency(donation.amount)}</p>
                      <p className="mt-1 text-xs text-on-surface-variant">{formatDate(donation.date)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      <ProjectFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        organizationId={project.organizationId}
        project={project}
      />

      <Dialog.Root open={addMemberOpen} onOpenChange={setAddMemberOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Adicionar membro</DialogTitle>
            <DialogDescription>
              Vincule ao projeto um usuario ja pertencente a organizacao deste workspace.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              setMemberError('');
              addMemberMutation.mutate();
            }}
          >
            <FormField label="Membro da organizacao" htmlFor="project-member-user">
              <select
                id="project-member-user"
                className="h-12 w-full rounded-xl border border-outline-variant/25 bg-surface-lowest px-4 text-sm text-on-surface outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/10"
                value={memberUserId}
                onChange={(event) => setMemberUserId(event.target.value)}
                required
              >
                <option value="">Selecione um usuario</option>
                {availableMembers.map((member) => (
                  <option key={member.userId} value={member.userId}>
                    {member.user.name} - {member.user.email}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Papel no projeto" htmlFor="project-member-role">
              <select
                id="project-member-role"
                className="h-12 w-full rounded-xl border border-outline-variant/25 bg-surface-lowest px-4 text-sm text-on-surface outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/10"
                value={memberRole}
                onChange={(event) => setMemberRole(event.target.value as ProjectMemberRole)}
              >
                <option value={ProjectMemberRole.COORDINATOR}>Coordinator</option>
                <option value={ProjectMemberRole.VOLUNTEER}>Volunteer</option>
                <option value={ProjectMemberRole.OBSERVER}>Observer</option>
              </select>
            </FormField>

            {memberError ? (
              <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
                {memberError}
              </p>
            ) : null}

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setAddMemberOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={addMemberMutation.isPending || !memberUserId}>
                {addMemberMutation.isPending ? 'Adicionando...' : 'Adicionar membro'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog.Root>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir projeto"
        description={`Deseja excluir "${project.title}"? Esta acao remove o projeto da operacao ativa.`}
        confirmLabel="Excluir projeto"
        onConfirm={async () => {
          await deleteProjectMutation.mutateAsync();
        }}
        loading={deleteProjectMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => {
          if (!open) {
            setMemberToRemove(null);
          }
        }}
        title="Remover membro do projeto"
        description={`Deseja remover ${memberToRemove?.user?.name ?? 'este membro'} do projeto?`}
        confirmLabel="Remover membro"
        onConfirm={async () => {
          if (!memberToRemove) {
            return;
          }
          await removeMemberMutation.mutateAsync(memberToRemove.userId);
        }}
        loading={removeMemberMutation.isPending}
      />
    </div>
  );
}
