'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Mail,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  InviteOrganizationMemberInput,
  Organization,
  OrganizationMember,
  OrgRole,
} from '@causahub/shared-types';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { FormField } from '@/components/shared/form-field';
import { PageHeader } from '@/components/layout/page-header';
import { SectionCard } from '@/components/shared/section-card';
import { OrganizationFormDialog } from '@/components/features/organizations/organization-form-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { api, getApiErrorMessage } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useOrganizationStore } from '@/store/organization.store';

const ROLE_LABELS = {
  ADMIN: 'Admin',
  MEMBER: 'Member',
  VIEWER: 'Viewer',
} as const;

export default function OrganizationsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const activeOrganizationId = useOrganizationStore((state) => state.activeOrganizationId);
  const setActiveOrganizationId = useOrganizationStore(
    (state) => state.setActiveOrganizationId,
  );
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<OrganizationMember | null>(null);
  const [invite, setInvite] = useState<InviteOrganizationMemberInput>({
    email: '',
    role: OrgRole.MEMBER,
  });
  const [inviteError, setInviteError] = useState('');

  const organizationsQuery = useQuery({
    queryKey: ['organizations', 'page'],
    queryFn: () =>
      api.get<Organization[]>('/organizations').then((response) => response.data),
  });

  const filteredOrganizations = useMemo(() => {
    const organizations = organizationsQuery.data ?? [];
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return organizations;
    }

    return organizations.filter((organization) => {
      const haystack = [
        organization.name,
        organization.email,
        organization.description,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalizedSearch);
    });
  }, [organizationsQuery.data, search]);

  const selectedOrganization =
    filteredOrganizations.find((organization) => organization.id === activeOrganizationId) ??
    organizationsQuery.data?.find((organization) => organization.id === activeOrganizationId) ??
    organizationsQuery.data?.[0] ??
    null;

  const membersQuery = useQuery({
    queryKey: ['organization-members', selectedOrganization?.id],
    queryFn: () =>
      api
        .get<OrganizationMember[]>(`/organizations/${selectedOrganization?.id}/members`)
        .then((response) => response.data),
    enabled: Boolean(selectedOrganization?.id),
  });

  const inviteMutation = useMutation({
    mutationFn: (payload: InviteOrganizationMemberInput) =>
      api
        .post<OrganizationMember>(`/organizations/${selectedOrganization?.id}/invitations`, payload)
        .then((response) => response.data),
    onSuccess: async () => {
      toast.success('Membro convidado', 'O usuario foi adicionado ao workspace com sucesso.');
      setInvite({ email: '', role: OrgRole.MEMBER });
      setInviteError('');
      setInviteOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['organization-members'] }),
        queryClient.invalidateQueries({ queryKey: ['organizations'] }),
      ]);
    },
    onError: (mutationError) => {
      setInviteError(
        getApiErrorMessage(
          mutationError,
          'Nao foi possivel convidar este membro agora. Verifique o e-mail e tente novamente.',
        ),
      );
    },
  });

  const updateMemberRoleMutation = useMutation({
    mutationFn: ({
      userId,
      role,
    }: {
      userId: string;
      role: OrgRole;
    }) =>
      api
        .patch<OrganizationMember>(
          `/organizations/${selectedOrganization?.id}/members/${userId}`,
          { role },
        )
        .then((response) => response.data),
    onSuccess: async () => {
      toast.success('Permissao atualizada', 'O papel do membro foi ajustado.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['organization-members'] }),
        queryClient.invalidateQueries({ queryKey: ['organizations'] }),
      ]);
    },
    onError: (mutationError) => {
      toast.error(
        'Falha ao atualizar papel',
        getApiErrorMessage(mutationError, 'Nao foi possivel atualizar o papel do membro.'),
      );
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) =>
      api.delete(`/organizations/${selectedOrganization?.id}/members/${userId}`),
    onSuccess: async () => {
      toast.success('Membro removido', 'O acesso ao workspace foi revogado.');
      setMemberToRemove(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['organization-members'] }),
        queryClient.invalidateQueries({ queryKey: ['organizations'] }),
      ]);
    },
    onError: (mutationError) => {
      toast.error(
        'Falha ao remover membro',
        getApiErrorMessage(mutationError, 'Nao foi possivel remover o membro agora.'),
      );
    },
  });

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Tenant management"
        title="Organizations"
        description="Selecione o workspace ativo, gerencie dados institucionais e controle o acesso do time com RBAC por organizacao."
        action={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Nova organizacao
          </Button>
        }
      />

      <div className="grid gap-8 xl:grid-cols-[1.7fr_1fr]">
        <div className="space-y-6">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <Input
              className="pl-11"
              placeholder="Buscar organizations por nome, email ou descricao..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {organizationsQuery.isError ? (
            <ErrorState description="Nao foi possivel carregar as organizations disponiveis para sua conta." />
          ) : organizationsQuery.isLoading ? (
            <div className="grid gap-5 md:grid-cols-2">
              <Skeleton className="h-44 w-full rounded-[1.75rem]" />
              <Skeleton className="h-44 w-full rounded-[1.75rem]" />
            </div>
          ) : filteredOrganizations.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="Nenhuma organizacao encontrada"
              description={
                search
                  ? 'Nao encontramos nenhuma organizacao para esse filtro. Ajuste a busca ou crie um novo workspace.'
                  : 'Sua conta ainda nao participa de nenhuma organizacao. Crie a primeira para ativar o ERP.'
              }
              actionLabel="Criar organizacao"
              onAction={() => setCreateOpen(true)}
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {filteredOrganizations.map((organization) => {
                const isActive = selectedOrganization?.id === organization.id;
                return (
                  <button
                    key={organization.id}
                    type="button"
                    onClick={() => setActiveOrganizationId(organization.id)}
                    className="group relative overflow-hidden rounded-[1.75rem] bg-surface-lowest p-6 text-left shadow-[0_20px_40px_rgba(15,23,42,0.04)] transition-all hover:-translate-y-1 hover:shadow-[0_24px_48px_rgba(15,23,42,0.08)]"
                  >
                    <div
                      className={`absolute inset-y-0 left-0 w-1.5 rounded-full ${
                        isActive ? 'bg-secondary opacity-100' : 'bg-secondary opacity-0 group-hover:opacity-100'
                      }`}
                    />
                    <div className="flex items-start gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-low text-secondary">
                        <Building2 className="h-6 w-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-headline text-lg font-bold text-on-surface">
                              {organization.name}
                            </p>
                            <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">
                              {organization.description || 'Workspace pronto para governanca, projetos e fundraising.'}
                            </p>
                          </div>
                          <Badge
                            variant={
                              organization.membershipRole === 'ADMIN' ? 'default' : 'secondary'
                            }
                          >
                            {organization.membershipRole
                              ? ROLE_LABELS[organization.membershipRole]
                              : 'Global'}
                          </Badge>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-semibold text-on-surface-variant">
                          <span className="flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5" />
                            {organization.memberCount} membros
                          </span>
                          {organization.email ? (
                            <span className="flex items-center gap-1.5">
                              <Mail className="h-3.5 w-3.5" />
                              {organization.email}
                            </span>
                          ) : null}
                        </div>

                        <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-secondary">
                          Abrir workspace
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <SectionCard
            title="Workspace ativo"
            description="Resumo institucional e acoes rapidas sobre a organizacao selecionada."
            action={
              selectedOrganization ? (
                <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                  Editar
                </Button>
              ) : null
            }
          >
            {selectedOrganization ? (
              <div className="space-y-5">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-low text-secondary">
                  <Building2 className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold">{selectedOrganization.name}</h3>
                  <p className="mt-2 text-sm leading-6 text-on-surface-variant">
                    {selectedOrganization.description || 'Sem descricao cadastrada para esta organizacao.'}
                  </p>
                </div>
                <div className="space-y-3 rounded-2xl bg-surface-low p-4">
                  <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                    <Users className="h-4 w-4" />
                    <span>{selectedOrganization.memberCount} membros ativos</span>
                  </div>
                  {selectedOrganization.email ? (
                    <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                      <Mail className="h-4 w-4" />
                      <span>{selectedOrganization.email}</span>
                    </div>
                  ) : null}
                  {selectedOrganization.phone ? (
                    <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                      <Phone className="h-4 w-4" />
                      <span>{selectedOrganization.phone}</span>
                    </div>
                  ) : null}
                </div>
                <div className="rounded-2xl bg-primary-container px-5 py-4 text-white">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-5 w-5 text-blue-200" />
                    <div>
                      <p className="text-sm font-semibold">Escopo ativo protegido</p>
                      <p className="mt-1 text-xs text-slate-300">
                        Projetos, doadores e doacoes seguem o tenant selecionado no topo.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-on-surface-variant">
                Selecione uma organizacao ou crie um novo workspace.
              </p>
            )}
          </SectionCard>
        </div>
      </div>

      <SectionCard
        title="Membros da organizacao"
        description="Convide membros existentes, altere papéis e remova acesso do workspace ativo."
        action={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setInviteOpen(true)}
            disabled={!selectedOrganization}
          >
            <UserPlus className="h-4 w-4" />
            Convidar membro
          </Button>
        }
      >
        {!selectedOrganization ? (
          <p className="text-sm text-on-surface-variant">
            Selecione uma organizacao para gerenciar o time.
          </p>
        ) : membersQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : membersQuery.isError ? (
          <ErrorState description="Nao foi possivel carregar os membros desta organizacao." />
        ) : !membersQuery.data?.length ? (
          <EmptyState
            icon={Users}
            title="Nenhum membro encontrado"
            description="Convide pessoas ja cadastradas na plataforma para operar este workspace."
            actionLabel="Convidar membro"
            onAction={() => setInviteOpen(true)}
          />
        ) : (
          <div className="space-y-3">
            {membersQuery.data.map((member) => (
              <div
                key={member.id}
                className="flex flex-col gap-3 rounded-2xl bg-surface-low px-4 py-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-on-surface">{member.user.name}</p>
                  <p className="text-sm text-on-surface-variant">{member.user.email}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <select
                    className="h-10 rounded-xl border border-outline-variant/25 bg-white px-3 text-sm text-on-surface outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/10"
                    value={member.role}
                    onChange={(event) =>
                      updateMemberRoleMutation.mutate({
                        userId: member.userId,
                        role: event.target.value as OrgRole,
                      })
                    }
                    disabled={updateMemberRoleMutation.isPending}
                  >
                    <option value={OrgRole.ADMIN}>Admin</option>
                    <option value={OrgRole.MEMBER}>Member</option>
                    <option value={OrgRole.VIEWER}>Viewer</option>
                  </select>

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

      <OrganizationFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      <OrganizationFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        organization={selectedOrganization}
      />

      <Dialog.Root open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Convidar membro</DialogTitle>
            <DialogDescription>
              Adicione um usuario ja cadastrado na plataforma ao workspace ativo por e-mail.
            </DialogDescription>
          </DialogHeader>

          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              setInviteError('');
              inviteMutation.mutate({
                email: invite.email.trim(),
                role: invite.role,
              });
            }}
          >
            <FormField label="E-mail do usuario" htmlFor="invite-email">
              <Input
                id="invite-email"
                type="email"
                value={invite.email}
                onChange={(event) =>
                  setInvite((current) => ({ ...current, email: event.target.value }))
                }
                placeholder="membro@ong.org"
                required
              />
            </FormField>

            <FormField label="Papel inicial" htmlFor="invite-role">
              <select
                id="invite-role"
                className="h-12 w-full rounded-xl border border-outline-variant/25 bg-surface-lowest px-4 text-sm text-on-surface outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/10"
                value={invite.role}
                onChange={(event) =>
                  setInvite((current) => ({
                    ...current,
                    role: event.target.value as OrgRole,
                  }))
                }
              >
                <option value={OrgRole.ADMIN}>Admin</option>
                <option value={OrgRole.MEMBER}>Member</option>
                <option value={OrgRole.VIEWER}>Viewer</option>
              </select>
            </FormField>

            {inviteError ? (
              <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
                {inviteError}
              </p>
            ) : null}

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={inviteMutation.isPending || !invite.email.trim()}>
                {inviteMutation.isPending ? 'Convidando...' : 'Convidar membro'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog.Root>

      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => {
          if (!open) {
            setMemberToRemove(null);
          }
        }}
        title="Remover membro"
        description={`Deseja remover ${memberToRemove?.user.name ?? 'este membro'} da organizacao ativa?`}
        confirmLabel="Remover acesso"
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
