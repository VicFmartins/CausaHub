'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Edit3, HandHeart, Mail, Phone, Plus, Trash2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Donation, DonorDetail } from '@causahub/shared-types';
import { DonationFormDialog } from '@/components/features/donations/donation-form-dialog';
import { DonorFormDialog } from '@/components/features/donors/donor-form-dialog';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { PageHeader } from '@/components/layout/page-header';
import { SectionCard } from '@/components/shared/section-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api, getApiErrorMessage } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function DonorDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const donorId = params.id;
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [donationOpen, setDonationOpen] = useState(false);

  const donorQuery = useQuery({
    queryKey: ['donor', donorId],
    queryFn: () => api.get<DonorDetail>(`/donors/${donorId}`).then((response) => response.data),
    enabled: Boolean(donorId),
  });

  const deleteDonorMutation = useMutation({
    mutationFn: () => api.delete(`/donors/${donorId}`),
    onSuccess: async () => {
      toast.success('Doador removido', 'O registro foi excluido com confirmacao.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['donors'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      router.push('/donors');
    },
    onError: (mutationError) => {
      toast.error(
        'Falha ao remover doador',
        getApiErrorMessage(mutationError, 'Nao foi possivel remover o doador agora.'),
      );
    },
  });

  const donor = donorQuery.data;
  const donations = useMemo(() => donor?.donations ?? [], [donor?.donations]);
  const totalDonated = donations.reduce((sum, donation: Donation) => sum + donation.amount, 0);

  if (donorQuery.isLoading) {
    return <div className="space-y-4"><div className="skeleton h-28 w-full" /><div className="skeleton h-64 w-full" /></div>;
  }

  if (donorQuery.isError || !donor) {
    return (
      <ErrorState
        title="Doador nao encontrado"
        description="Nao foi possivel carregar os detalhes deste doador."
        actionLabel="Voltar para doadores"
        onAction={() => router.push('/donors')}
      />
    );
  }

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Donor detail"
        title={donor.name}
        description={donor.notes || 'Registro completo do relacionamento e historico de doacoes.'}
        action={
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link href="/donors">
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Link>
            </Button>
            <Button onClick={() => setDonationOpen(true)}>
              <Plus className="h-4 w-4" />
              Registrar doação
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
        <SectionCard title="Tipo">
          <Badge variant="secondary">{donor.type === 'PERSON' ? 'Pessoa fisica' : 'Empresa'}</Badge>
        </SectionCard>
        <SectionCard title="Total doado">
          <p className="text-3xl font-extrabold tabular-nums text-secondary">
            {formatCurrency(totalDonated || donor.totalDonated || 0)}
          </p>
        </SectionCard>
        <SectionCard title="Numero de doacoes">
          <p className="text-3xl font-extrabold tabular-nums">{donations.length}</p>
        </SectionCard>
        <SectionCard title="Ultima doacao">
          <p className="text-sm text-on-surface-variant">
            {donor.lastDonationAt ? formatDate(donor.lastDonationAt) : 'Sem historico'}
          </p>
        </SectionCard>
      </div>

      <div className="grid gap-8 xl:grid-cols-[1fr_1.15fr]">
        <SectionCard title="Dados do relacionamento" description="Cadastro principal e contexto de contato do doador.">
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3 text-on-surface-variant">
              <Mail className="h-4 w-4 text-secondary" />
              <span>{donor.email || 'Sem e-mail cadastrado'}</span>
            </div>
            <div className="flex items-center gap-3 text-on-surface-variant">
              <Phone className="h-4 w-4 text-secondary" />
              <span>{donor.phone || 'Sem telefone cadastrado'}</span>
            </div>
            <div className="rounded-2xl bg-surface-low px-4 py-4 text-on-surface-variant">
              {donor.notes || 'Sem observacoes adicionais para este relacionamento.'}
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Historico de doacoes" description="Linha do tempo real de contribuicoes vinculadas a este doador.">
          {!donations.length ? (
            <EmptyState
              icon={HandHeart}
              title="Sem doacoes registradas"
              description="Este doador ainda nao possui movimentacoes financeiras visiveis."
            />
          ) : (
            <div className="space-y-3">
              {donations.map((donation) => (
                <div key={donation.id} className="rounded-2xl bg-surface-low px-4 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-on-surface">
                        {donation.project?.title || 'Doacao sem projeto vinculado'}
                      </p>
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

      <DonationFormDialog
        open={donationOpen}
        onOpenChange={setDonationOpen}
        organizationId={donor.organizationId}
        donorId={donorId}
      />

      <DonorFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        organizationId={donor.organizationId}
        donor={donor}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir doador"
        description={`Deseja excluir ${donor.name}? O historico associado deixa de aparecer no CRM.`}
        confirmLabel="Excluir doador"
        onConfirm={async () => {
          await deleteDonorMutation.mutateAsync();
        }}
        loading={deleteDonorMutation.isPending}
      />
    </div>
  );
}
