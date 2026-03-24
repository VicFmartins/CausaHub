'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowUpRight, Edit3, HandHeart, Plus, Search, Trash2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Donor, Organization, PaginatedResponse } from '@causahub/shared-types';
import { DonorFormDialog } from '@/components/features/donors/donor-form-dialog';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DataTable } from '@/components/shared/data-table';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { PageHeader } from '@/components/layout/page-header';
import { SectionCard } from '@/components/shared/section-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, getApiErrorMessage } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useOrganizationStore } from '@/store/organization.store';

export default function DonorsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const activeOrganizationId = useOrganizationStore((state) => state.activeOrganizationId);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [donorDialogOpen, setDonorDialogOpen] = useState(false);
  const [editingDonor, setEditingDonor] = useState<Donor | null>(null);
  const [donorToDelete, setDonorToDelete] = useState<Donor | null>(null);

  const organizationsQuery = useQuery({
    queryKey: ['organizations', 'donors'],
    queryFn: () =>
      api.get<Organization[]>('/organizations').then((response) => response.data),
  });

  const donorsQuery = useQuery({
    queryKey: ['donors', page, search, activeOrganizationId],
    queryFn: () =>
      api
        .get<PaginatedResponse<Donor>>('/donors', {
          params: {
            page,
            limit: 20,
            search: search || undefined,
            organizationId: activeOrganizationId || undefined,
          },
        })
        .then((response) => response.data),
  });

  const deleteDonorMutation = useMutation({
    mutationFn: (donorId: string) => api.delete(`/donors/${donorId}`),
    onSuccess: async () => {
      toast.success('Doador removido', 'O registro foi excluido com confirmacao.');
      setDonorToDelete(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['donors'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
    onError: (mutationError) => {
      toast.error(
        'Falha ao remover doador',
        getApiErrorMessage(mutationError, 'Nao foi possivel remover o doador agora.'),
      );
    },
  });

  const currentOrganization =
    organizationsQuery.data?.find((organization) => organization.id === activeOrganizationId) ??
    null;
  const donors = useMemo(() => donorsQuery.data?.data ?? [], [donorsQuery.data?.data]);
  const totalDonated = useMemo(
    () => donors.reduce((sum, donor) => sum + (donor.totalDonated ?? 0), 0),
    [donors],
  );

  const columns = [
    {
      key: 'name',
      header: 'Doador',
      render: (row: Donor) => (
        <div>
          <p className="font-semibold text-on-surface">{row.name}</p>
          <p className="mt-1 text-xs text-on-surface-variant">{row.email ?? row.phone ?? 'Sem contato principal'}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Tipo',
      render: (row: Donor) => (
        <Badge variant="secondary">
          {row.type === 'PERSON' ? 'Pessoa fisica' : 'Empresa'}
        </Badge>
      ),
    },
    {
      key: 'lastDonationAt',
      header: 'Ultima doacao',
      render: (row: Donor) => (row.lastDonationAt ? formatDate(row.lastDonationAt) : 'Sem historico'),
    },
    {
      key: 'totalDonated',
      header: 'Total doado',
      render: (row: Donor) => (
        <span className="tabular-nums font-semibold text-secondary">
          {formatCurrency(row.totalDonated ?? 0)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Acoes',
      className: 'w-[220px]',
      render: (row: Donor) => (
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/donors/${row.id}`}>
              <ArrowUpRight className="h-4 w-4" />
              Ver detalhe
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditingDonor(row);
              setDonorDialogOpen(true);
            }}
          >
            <Edit3 className="h-4 w-4" />
            Editar
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-700 hover:bg-red-50 hover:text-red-700"
            onClick={() => setDonorToDelete(row)}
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
          eyebrow="Fundraising CRM"
          title="Doadores dependem de um workspace ativo"
          description="Selecione uma organizacao antes de consultar ou cadastrar relacionamento com doadores."
        />
        <EmptyState
          icon={HandHeart}
          title="Nenhuma organizacao ativa"
          description="Escolha o tenant correto na area de organizations para isolar a base de doadores."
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
        eyebrow="Fundraising CRM"
        title="Doadores"
        description={
          currentOrganization
            ? `Base de relacionamento e historico de captacao de ${currentOrganization.name}.`
            : 'Base de relacionamento e historico de captacao.'
        }
        action={
          <Button
            onClick={() => {
              setEditingDonor(null);
              setDonorDialogOpen(true);
            }}
            disabled={!activeOrganizationId}
          >
            <Plus className="h-4 w-4" />
            Novo doador
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <SectionCard title="Doadores nesta pagina">
          <p className="text-3xl font-extrabold tabular-nums">{donors.length}</p>
        </SectionCard>
        <SectionCard title="Com contato principal">
          <p className="text-3xl font-extrabold tabular-nums">
            {donors.filter((donor) => Boolean(donor.email || donor.phone)).length}
          </p>
        </SectionCard>
        <SectionCard title="Volume agregado">
          <p className="text-3xl font-extrabold tabular-nums">{formatCurrency(totalDonated)}</p>
        </SectionCard>
      </div>

      <SectionCard
        title="Base de relacionamento"
        description="Busca real por nome ou e-mail, com detalhe, edicao e exclusao do registro."
        action={
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <Input
              className="pl-11"
              placeholder="Buscar por nome ou e-mail..."
              value={search}
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
            />
          </div>
        }
      >
        {donorsQuery.isError ? (
          <ErrorState description="Nao foi possivel carregar os doadores. Revise a sessao e o workspace ativo." />
        ) : (
          <DataTable
            columns={columns}
            data={donors}
            keyField="id"
            page={page}
            totalPages={donorsQuery.data?.totalPages ?? 1}
            onPageChange={setPage}
            isLoading={donorsQuery.isLoading}
            emptyMessage="Nenhum doador encontrado para este workspace."
          />
        )}
      </SectionCard>

      {activeOrganizationId ? (
        <DonorFormDialog
          open={donorDialogOpen}
          onOpenChange={setDonorDialogOpen}
          organizationId={activeOrganizationId}
          donor={editingDonor}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(donorToDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setDonorToDelete(null);
          }
        }}
        title="Excluir doador"
        description={`Deseja excluir ${donorToDelete?.name ?? 'este doador'}? O historico associado deixa de aparecer no CRM.`}
        confirmLabel="Excluir doador"
        onConfirm={async () => {
          if (!donorToDelete) {
            return;
          }
          await deleteDonorMutation.mutateAsync(donorToDelete.id);
        }}
        loading={deleteDonorMutation.isPending}
      />
    </div>
  );
}
