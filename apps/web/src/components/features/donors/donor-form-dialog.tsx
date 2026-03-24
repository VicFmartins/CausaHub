'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CreateDonorInput,
  Donor,
  DonorType,
  UpdateDonorInput,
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

interface DonorFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string;
  donor?: Donor | null;
}

interface DonorFormState {
  name: string;
  email: string;
  phone: string;
  document: string;
  type: DonorType;
  notes: string;
}

function buildInitialState(donor?: Donor | null): DonorFormState {
  return {
    name: donor?.name ?? '',
    email: donor?.email ?? '',
    phone: donor?.phone ?? '',
    document: donor?.document ?? '',
    type: donor?.type ?? DonorType.PERSON,
    notes: donor?.notes ?? '',
  };
}

export function DonorFormDialog({
  open,
  onOpenChange,
  organizationId,
  donor,
}: DonorFormDialogProps) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<DonorFormState>(buildInitialState(donor));
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(buildInitialState(donor));
      setError('');
    }
  }, [open, donor]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload: CreateDonorInput | UpdateDonorInput = {
        name: form.name.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        document: form.document.trim() || undefined,
        notes: form.notes.trim() || undefined,
        type: form.type,
        ...(donor ? {} : { organizationId }),
      };

      if (donor) {
        return api.patch<Donor>(`/donors/${donor.id}`, payload).then((response) => response.data);
      }

      return api.post<Donor>('/donors', payload).then((response) => response.data);
    },
    onSuccess: async () => {
      toast.success(
        donor ? 'Doador atualizado' : 'Doador cadastrado',
        donor
          ? 'As informacoes do relacionamento foram atualizadas.'
          : 'O doador ja esta disponivel na base do tenant.',
      );
      onOpenChange(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['donors'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
    onError: (mutationError) => {
      setError(
        getApiErrorMessage(
          mutationError,
          'Nao foi possivel salvar o doador agora. Revise os dados e tente novamente.',
        ),
      );
    },
  });

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{donor ? 'Editar doador' : 'Novo doador'}</DialogTitle>
          <DialogDescription>
            {donor
              ? 'Atualize o relacionamento e os dados cadastrais do doador.'
              : 'Cadastre um novo doador no tenant ativo.'}
          </DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-4 md:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            setError('');
            mutation.mutate();
          }}
        >
          <FormField label="Nome" htmlFor="donor-form-name">
            <Input
              id="donor-form-name"
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Maria Oliveira"
              required
            />
          </FormField>

          <FormField label="Tipo" htmlFor="donor-form-type">
            <select
              id="donor-form-type"
              className="h-12 rounded-xl border border-outline-variant/25 bg-surface-lowest px-4 text-sm text-on-surface outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/10"
              value={form.type}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  type: event.target.value as DonorType,
                }))
              }
            >
              <option value={DonorType.PERSON}>Pessoa fisica</option>
              <option value={DonorType.COMPANY}>Empresa</option>
            </select>
          </FormField>

          <FormField label="E-mail" htmlFor="donor-form-email">
            <Input
              id="donor-form-email"
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({ ...current, email: event.target.value }))
              }
              placeholder="captacao@empresa.com"
            />
          </FormField>

          <FormField label="Telefone" htmlFor="donor-form-phone">
            <Input
              id="donor-form-phone"
              value={form.phone}
              onChange={(event) =>
                setForm((current) => ({ ...current, phone: event.target.value }))
              }
              placeholder="(11) 99999-9999"
            />
          </FormField>

          <FormField label="CPF/CNPJ" htmlFor="donor-form-document" className="md:col-span-2">
            <Input
              id="donor-form-document"
              value={form.document}
              onChange={(event) =>
                setForm((current) => ({ ...current, document: event.target.value }))
              }
              placeholder="Documento sem formatacao"
            />
          </FormField>

          <FormField label="Notas" htmlFor="donor-form-notes" className="md:col-span-2">
            <Textarea
              id="donor-form-notes"
              value={form.notes}
              onChange={(event) =>
                setForm((current) => ({ ...current, notes: event.target.value }))
              }
              placeholder="Historico de relacionamento, origem do lead e observacoes relevantes."
            />
          </FormField>

          {error ? (
            <p className="md:col-span-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
              {error}
            </p>
          ) : null}

          <div className="md:col-span-2 flex flex-wrap justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={mutation.isPending || !form.name.trim()}>
              {mutation.isPending ? 'Salvando...' : donor ? 'Salvar alteracoes' : 'Cadastrar doador'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog.Root>
  );
}
