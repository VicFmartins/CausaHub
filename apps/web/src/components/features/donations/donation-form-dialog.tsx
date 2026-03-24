'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CreateDonationInput,
  Donation,
  DonationMethod,
  Donor,
  PaginatedResponse,
  Project,
} from '@causahub/shared-types';
import { FormField } from '@/components/shared/form-field';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api, getApiErrorMessage } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

interface DonationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string;
  /** Pre-fills and hides the donor selector when provided */
  donorId?: string;
}

const METHOD_LABELS: Record<DonationMethod, string> = {
  PIX: 'Pix',
  BOLETO: 'Boleto',
  CARD: 'Cartão',
  TRANSFER: 'Transferência',
  OTHER: 'Outro',
};

const SELECT_CLASS =
  'h-12 w-full rounded-xl border border-outline-variant/25 bg-surface-lowest px-4 text-sm text-on-surface outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/10 disabled:cursor-not-allowed disabled:opacity-50';

function buildInitialState(donorId?: string) {
  return {
    donorId: donorId ?? '',
    projectId: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    method: DonationMethod.PIX,
    notes: '',
  };
}

export function DonationFormDialog({
  open,
  onOpenChange,
  organizationId,
  donorId,
}: DonationFormDialogProps) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState(buildInitialState(donorId));
  const [formError, setFormError] = useState('');

  function set(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleClose() {
    onOpenChange(false);
    setForm(buildInitialState(donorId));
    setFormError('');
  }

  // Only fetch donors when no donorId is pre-filled
  const donorsQuery = useQuery({
    queryKey: ['donors', 'donation-form', organizationId],
    queryFn: () =>
      api
        .get<PaginatedResponse<Donor>>('/donors', {
          params: { organizationId, limit: 100 },
        })
        .then((r) => r.data.data),
    enabled: open && !donorId,
  });

  const projectsQuery = useQuery({
    queryKey: ['projects', 'donation-form', organizationId],
    queryFn: () =>
      api
        .get<PaginatedResponse<Project>>('/projects', {
          params: { organizationId, limit: 100 },
        })
        .then((r) => r.data.data),
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: () => {
      const payload: CreateDonationInput = {
        donorId: form.donorId,
        projectId: form.projectId || null,
        organizationId,
        amount: parseFloat(form.amount),
        date: form.date,
        method: form.method as DonationMethod,
        notes: form.notes || undefined,
      };
      return api.post<Donation>('/donations', payload).then((r) => r.data);
    },
    onSuccess: async () => {
      toast.success('Doação registrada', 'A contribuição foi registrada com sucesso.');
      handleClose();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['donations'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['donor', form.donorId] }),
        queryClient.invalidateQueries({ queryKey: ['donors'] }),
      ]);
    },
    onError: (err) => {
      setFormError(getApiErrorMessage(err, 'Não foi possível registrar a doação.'));
    },
  });

  const canSubmit =
    Boolean(form.donorId) &&
    Boolean(form.amount) &&
    parseFloat(form.amount) > 0 &&
    Boolean(form.date);

  return (
    <Dialog.Root open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Registrar doação</DialogTitle>
          <DialogDescription>
            Registre uma nova contribuição financeira para a organização.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setFormError('');
            createMutation.mutate();
          }}
        >
          {!donorId ? (
            <FormField label="Doador" htmlFor="donation-donor">
              <select
                id="donation-donor"
                className={SELECT_CLASS}
                value={form.donorId}
                onChange={(e) => set('donorId', e.target.value)}
                required
                disabled={donorsQuery.isLoading}
              >
                <option value="">
                  {donorsQuery.isLoading ? 'Carregando doadores...' : 'Selecione o doador'}
                </option>
                {(donorsQuery.data ?? []).map((donor) => (
                  <option key={donor.id} value={donor.id}>
                    {donor.name}
                  </option>
                ))}
              </select>
            </FormField>
          ) : null}

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Valor (R$)" htmlFor="donation-amount">
              <Input
                id="donation-amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0,00"
                value={form.amount}
                onChange={(e) => set('amount', e.target.value)}
                required
              />
            </FormField>

            <FormField label="Data" htmlFor="donation-date">
              <Input
                id="donation-date"
                type="date"
                value={form.date}
                onChange={(e) => set('date', e.target.value)}
                required
              />
            </FormField>
          </div>

          <FormField label="Método de pagamento" htmlFor="donation-method">
            <select
              id="donation-method"
              className={SELECT_CLASS}
              value={form.method}
              onChange={(e) => set('method', e.target.value)}
            >
              {Object.entries(METHOD_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Projeto vinculado (opcional)" htmlFor="donation-project">
            <select
              id="donation-project"
              className={SELECT_CLASS}
              value={form.projectId}
              onChange={(e) => set('projectId', e.target.value)}
              disabled={projectsQuery.isLoading}
            >
              <option value="">Sem projeto vinculado</option>
              {(projectsQuery.data ?? []).map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Observações (opcional)" htmlFor="donation-notes">
            <Textarea
              id="donation-notes"
              placeholder="Contexto, condições ou detalhes da doação..."
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
            />
          </FormField>

          {formError ? (
            <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-3 pt-1">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createMutation.isPending || !canSubmit}>
              {createMutation.isPending ? 'Registrando...' : 'Registrar doação'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog.Root>
  );
}
