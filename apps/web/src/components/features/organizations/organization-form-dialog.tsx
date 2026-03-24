'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CreateOrganizationInput,
  Organization,
  UpdateOrganizationInput,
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

interface OrganizationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organization?: Organization | null;
}

interface OrganizationFormState {
  name: string;
  email: string;
  phone: string;
  cnpj: string;
  description: string;
  logoUrl: string;
}

function buildInitialState(organization?: Organization | null): OrganizationFormState {
  return {
    name: organization?.name ?? '',
    email: organization?.email ?? '',
    phone: organization?.phone ?? '',
    cnpj: organization?.cnpj ?? '',
    description: organization?.description ?? '',
    logoUrl: organization?.logoUrl ?? '',
  };
}

export function OrganizationFormDialog({
  open,
  onOpenChange,
  organization,
}: OrganizationFormDialogProps) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<OrganizationFormState>(buildInitialState(organization));
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(buildInitialState(organization));
      setError('');
    }
  }, [open, organization]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload: CreateOrganizationInput | UpdateOrganizationInput = {
        name: form.name.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        cnpj: form.cnpj.trim() || undefined,
        description: form.description.trim() || undefined,
        logoUrl: form.logoUrl.trim() || undefined,
      };

      if (organization) {
        return api
          .patch<Organization>(`/organizations/${organization.id}`, payload)
          .then((response) => response.data);
      }

      return api.post<Organization>('/organizations', payload).then((response) => response.data);
    },
    onSuccess: async () => {
      toast.success(
        organization ? 'Organizacao atualizada' : 'Organizacao criada',
        organization
          ? 'Os dados institucionais ja foram atualizados.'
          : 'O novo workspace ja esta disponivel para operacao.',
      );
      onOpenChange(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['organizations'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
    onError: (mutationError) => {
      setError(
        getApiErrorMessage(
          mutationError,
          'Nao foi possivel salvar a organizacao agora. Revise os dados e tente novamente.',
        ),
      );
    },
  });

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{organization ? 'Editar organizacao' : 'Nova organizacao'}</DialogTitle>
          <DialogDescription>
            {organization
              ? 'Atualize os dados institucionais do workspace.'
              : 'Crie um novo workspace para operar outra ONG no CausaHub.'}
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
          <FormField label="Nome" htmlFor="organization-form-name" className="md:col-span-2">
            <Input
              id="organization-form-name"
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Instituto CausaHub"
              required
            />
          </FormField>

          <FormField label="E-mail" htmlFor="organization-form-email">
            <Input
              id="organization-form-email"
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({ ...current, email: event.target.value }))
              }
              placeholder="contato@ong.org"
            />
          </FormField>

          <FormField label="Telefone" htmlFor="organization-form-phone">
            <Input
              id="organization-form-phone"
              value={form.phone}
              onChange={(event) =>
                setForm((current) => ({ ...current, phone: event.target.value }))
              }
              placeholder="(11) 99999-9999"
            />
          </FormField>

          <FormField label="CNPJ" htmlFor="organization-form-cnpj">
            <Input
              id="organization-form-cnpj"
              value={form.cnpj}
              onChange={(event) =>
                setForm((current) => ({ ...current, cnpj: event.target.value }))
              }
              placeholder="12345678000199"
            />
          </FormField>

          <FormField label="Logo URL" htmlFor="organization-form-logo">
            <Input
              id="organization-form-logo"
              type="url"
              value={form.logoUrl}
              onChange={(event) =>
                setForm((current) => ({ ...current, logoUrl: event.target.value }))
              }
              placeholder="https://cdn.exemplo/logo.png"
            />
          </FormField>

          <FormField label="Descricao" htmlFor="organization-form-description" className="md:col-span-2">
            <Textarea
              id="organization-form-description"
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              placeholder="Explique foco social, territorio e linha de atuacao."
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
              {mutation.isPending ? 'Salvando...' : organization ? 'Salvar alteracoes' : 'Criar organizacao'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog.Root>
  );
}
