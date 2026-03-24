'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CreateProjectInput,
  Project,
  ProjectStatus,
  UpdateProjectInput,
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
import { STATUS_LABELS } from './project-status-badge';

interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string;
  project?: Project | null;
}

interface ProjectFormState {
  title: string;
  description: string;
  status: ProjectStatus;
  budget: string;
  startDate: string;
  endDate: string;
}

function buildInitialState(project?: Project | null): ProjectFormState {
  return {
    title: project?.title ?? '',
    description: project?.description ?? '',
    status: project?.status ?? ProjectStatus.PLANNING,
    budget: project?.budget ? String(project.budget) : '',
    startDate: project?.startDate?.slice(0, 10) ?? '',
    endDate: project?.endDate?.slice(0, 10) ?? '',
  };
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  organizationId,
  project,
}: ProjectFormDialogProps) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<ProjectFormState>(buildInitialState(project));
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(buildInitialState(project));
      setError('');
    }
  }, [open, project]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload: CreateProjectInput | UpdateProjectInput = {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        status: form.status,
        budget: form.budget ? Number(form.budget) : undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        ...(project ? {} : { organizationId }),
      };

      if (project) {
        return api.patch<Project>(`/projects/${project.id}`, payload).then((response) => response.data);
      }

      return api.post<Project>('/projects', payload).then((response) => response.data);
    },
    onSuccess: async () => {
      toast.success(
        project ? 'Projeto atualizado' : 'Projeto criado',
        project
          ? 'As alteracoes ja estao refletidas no workspace.'
          : 'O novo projeto foi adicionado com sucesso.',
      );
      onOpenChange(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
    onError: (mutationError) => {
      setError(
        getApiErrorMessage(
          mutationError,
          'Nao foi possivel salvar o projeto agora. Revise os dados e tente novamente.',
        ),
      );
    },
  });

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{project ? 'Editar projeto' : 'Novo projeto'}</DialogTitle>
          <DialogDescription>
            {project
              ? 'Atualize escopo, status e janela de execucao do projeto.'
              : 'Crie um novo projeto dentro do tenant ativo.'}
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
          <FormField label="Titulo" htmlFor="project-form-title" className="md:col-span-2">
            <Input
              id="project-form-title"
              value={form.title}
              onChange={(event) =>
                setForm((current) => ({ ...current, title: event.target.value }))
              }
              placeholder="Programa de alfabetizacao comunitaria"
              required
            />
          </FormField>

          <FormField label="Descricao" htmlFor="project-form-description" className="md:col-span-2">
            <Textarea
              id="project-form-description"
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              placeholder="Objetivo, publico atendido e entregas principais."
            />
          </FormField>

          <FormField label="Status" htmlFor="project-form-status">
            <select
              id="project-form-status"
              className="h-12 rounded-xl border border-outline-variant/25 bg-surface-lowest px-4 text-sm text-on-surface outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/10"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as ProjectStatus,
                }))
              }
            >
              {Object.entries(STATUS_LABELS).map(([value, item]) => (
                <option key={value} value={value}>
                  {item.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Budget" htmlFor="project-form-budget">
            <Input
              id="project-form-budget"
              type="number"
              min="0"
              step="0.01"
              value={form.budget}
              onChange={(event) =>
                setForm((current) => ({ ...current, budget: event.target.value }))
              }
              placeholder="150000"
            />
          </FormField>

          <FormField label="Inicio" htmlFor="project-form-start">
            <Input
              id="project-form-start"
              type="date"
              value={form.startDate}
              onChange={(event) =>
                setForm((current) => ({ ...current, startDate: event.target.value }))
              }
            />
          </FormField>

          <FormField label="Fim" htmlFor="project-form-end">
            <Input
              id="project-form-end"
              type="date"
              value={form.endDate}
              onChange={(event) =>
                setForm((current) => ({ ...current, endDate: event.target.value }))
              }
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
            <Button type="submit" disabled={mutation.isPending || !form.title.trim()}>
              {mutation.isPending ? 'Salvando...' : project ? 'Salvar alteracoes' : 'Criar projeto'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog.Root>
  );
}
