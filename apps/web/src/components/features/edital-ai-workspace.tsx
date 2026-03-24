'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  FileText,
  Loader2,
  Sparkles,
  Target,
} from 'lucide-react';
import { AnalyzeEditalInput, EditalAnalysis } from '@causahub/shared-types';
import { ErrorState } from '@/components/shared/error-state';
import { FormField } from '@/components/shared/form-field';
import { PageHeader } from '@/components/layout/page-header';
import { SectionCard } from '@/components/shared/section-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api, getApiErrorMessage } from '@/lib/api';
import { cn } from '@/lib/utils';

function AdherenceScore({ score }: { score: number }) {
  const palette =
    score >= 86
      ? { badge: 'bg-emerald-100 text-emerald-700', bar: 'bg-emerald-500', label: 'Excelente' }
      : score >= 61
        ? { badge: 'bg-blue-100 text-blue-700', bar: 'bg-blue-500', label: 'Bom' }
        : score >= 31
          ? { badge: 'bg-amber-100 text-amber-700', bar: 'bg-amber-500', label: 'Parcial' }
          : { badge: 'bg-red-100 text-red-700', bar: 'bg-red-500', label: 'Baixo' };

  return (
    <SectionCard
      title="Score de aderencia"
      description="Leitura sintetica da compatibilidade entre o edital analisado e o contexto enviado."
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-low text-secondary">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-on-surface">Resultado consolidado</p>
              <p className="text-xs text-on-surface-variant">
                Score calculado pela IA protegida pelo backend NestJS
              </p>
            </div>
          </div>
          <span className={cn('rounded-full px-4 py-2 text-sm font-bold', palette.badge)}>
            {score}/100 - {palette.label}
          </span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-surface-high">
          <div className={cn('h-full rounded-full transition-all', palette.bar)} style={{ width: `${score}%` }} />
        </div>
      </div>
    </SectionCard>
  );
}

function StringList({ items }: { items: string[] }) {
  if (!items.length) {
    return <p className="text-sm text-on-surface-variant">Nenhum item identificado.</p>;
  }

  return (
    <ul className="space-y-3">
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="flex gap-3 text-sm text-on-surface">
          <ChevronRight className="mt-0.5 h-4 w-4 flex-shrink-0 text-secondary" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function EditalAiWorkspace() {
  const [payload, setPayload] = useState<AnalyzeEditalInput>({
    text: '',
    pdfUrl: '',
    organizationContext: '',
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EditalAnalysis | null>(null);
  const [error, setError] = useState('');

  const canSubmit = useMemo(
    () => Boolean(payload.text?.trim() || payload.pdfUrl?.trim()),
    [payload.pdfUrl, payload.text],
  );

  async function handleAnalyze() {
    if (!canSubmit) {
      setError('Cole o texto do edital ou informe uma URL publica de PDF.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const { data } = await api.post<EditalAnalysis>('/ai/edital/analyze', {
        text: payload.text?.trim() || undefined,
        pdfUrl: payload.pdfUrl?.trim() || undefined,
        organizationContext: payload.organizationContext?.trim() || undefined,
      });
      setResult(data);
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'Erro ao analisar o edital. Revise o conteudo enviado e tente novamente.',
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="AI workspace"
        title="Edital AI"
        description="A interface segue o design de referencia, mas o fluxo real continua protegido: frontend -> NestJS -> FastAPI -> Gemini."
      />

      <div className="grid gap-8 xl:grid-cols-[1.2fr_1fr]">
        <SectionCard
          title="Analise segura de edital"
          description="Cole o texto, envie uma URL de PDF publico e adicione contexto da ONG para enriquecer a resposta."
        >
          <div className="space-y-5">
            <FormField
              label="Texto do edital"
              htmlFor="edital-text"
              hint={`${(payload.text ?? '').length.toLocaleString('pt-BR')} caracteres`}
            >
              <Textarea
                id="edital-text"
                className="min-h-[220px] resize-y font-mono text-xs leading-relaxed"
                placeholder="Cole aqui o texto completo do edital..."
                value={payload.text ?? ''}
                onChange={(event) =>
                  setPayload((current) => ({ ...current, text: event.target.value }))
                }
                disabled={loading}
              />
            </FormField>

            <div className="flex items-center gap-4">
              <div className="h-px flex-1 bg-outline-variant/30" />
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-on-surface-variant">
                ou
              </span>
              <div className="h-px flex-1 bg-outline-variant/30" />
            </div>

            <FormField label="URL publica do PDF" htmlFor="edital-pdf">
              <Input
                id="edital-pdf"
                type="url"
                placeholder="https://exemplo.gov.br/edital.pdf"
                value={payload.pdfUrl ?? ''}
                onChange={(event) =>
                  setPayload((current) => ({ ...current, pdfUrl: event.target.value }))
                }
                disabled={loading}
              />
            </FormField>

            <FormField
              label="Contexto da organizacao"
              htmlFor="edital-context"
              hint="Opcional, mas recomendado para melhorar a aderencia da resposta."
            >
              <Input
                id="edital-context"
                placeholder="Ex: ONG de educacao infantil com foco em Recife-PE"
                value={payload.organizationContext ?? ''}
                onChange={(event) =>
                  setPayload((current) => ({
                    ...current,
                    organizationContext: event.target.value,
                  }))
                }
                disabled={loading}
              />
            </FormField>

            {error ? <ErrorState description={error} /> : null}

            <Button
              className="w-full sm:w-auto"
              size="lg"
              onClick={handleAnalyze}
              disabled={loading || !canSubmit}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analisando...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analisar com IA
                </>
              )}
            </Button>
          </div>
        </SectionCard>

        <SectionCard
          title="Guardrails ativos"
          description="O design foi integrado sem expor o provedor diretamente ao frontend."
        >
          <div className="space-y-4 text-sm text-on-surface-variant">
            <div className="rounded-2xl bg-surface-low px-4 py-4">
              <p className="font-semibold text-on-surface">Trilha protegida</p>
              <p className="mt-1">Toda chamada passa pelo backend NestJS autenticado antes de chegar ao servico Python.</p>
            </div>
            <div className="rounded-2xl bg-surface-low px-4 py-4">
              <p className="font-semibold text-on-surface">Observabilidade</p>
              <p className="mt-1">Prompt, resposta, tempo e usuario seguem sendo registrados no backend.</p>
            </div>
            <div className="rounded-2xl bg-surface-low px-4 py-4">
              <p className="font-semibold text-on-surface">Flexibilidade futura</p>
              <p className="mt-1">A UI conversa com um endpoint interno, mantendo abertura para troca de provedor no futuro.</p>
            </div>
          </div>
        </SectionCard>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-[1.75rem]" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-52 w-full rounded-[1.75rem]" />
            <Skeleton className="h-52 w-full rounded-[1.75rem]" />
          </div>
          <Skeleton className="h-56 w-full rounded-[1.75rem]" />
        </div>
      ) : null}

      {result ? (
        <div className="space-y-6">
          <AdherenceScore score={result.adherenceScore} />

          <SectionCard title={result.title} description={result.summary}>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl bg-surface-low p-4">
                <p className="text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-on-surface-variant">
                  Organizacao emissora
                </p>
                <p className="mt-2 text-sm font-semibold text-on-surface">{result.organization || 'Nao informado'}</p>
              </div>
              <div className="rounded-2xl bg-surface-low p-4">
                <p className="text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-on-surface-variant">
                  Prazo
                </p>
                <p className="mt-2 text-sm font-semibold text-on-surface">{result.deadline || 'Nao informado'}</p>
              </div>
              <div className="rounded-2xl bg-surface-low p-4">
                <p className="text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-on-surface-variant">
                  Orcamento total
                </p>
                <p className="mt-2 text-sm font-semibold text-on-surface">{result.totalBudget || 'Nao informado'}</p>
              </div>
            </div>
          </SectionCard>

          <div className="grid gap-6 xl:grid-cols-2">
            <SectionCard title="Areas elegiveis" description="Temas e frentes de atuacao identificados pela IA.">
              <div className="flex flex-wrap gap-2">
                {result.eligibleAreas.length ? (
                  result.eligibleAreas.map((area) => (
                    <Badge key={area} variant="secondary">
                      {area}
                    </Badge>
                  ))
                ) : (
                  <p className="text-sm text-on-surface-variant">Nenhuma area elegivel identificada.</p>
                )}
              </div>
            </SectionCard>

            <SectionCard title="Criterios de elegibilidade" description="Requisitos que a ONG precisa atender.">
              <StringList items={result.eligibilityCriteria} />
            </SectionCard>

            <SectionCard title="Documentos necessarios" description="Checklist inicial para preparar a submissao.">
              <StringList items={result.requiredDocuments} />
            </SectionCard>

            <SectionCard title="Motivos do score" description="Principais fatores usados para compor a nota de aderencia.">
              <StringList items={result.adherenceReasons} />
            </SectionCard>
          </div>

          <SectionCard
            title="Acoes recomendadas"
            description="Proximos passos objetivos para transformar a analise em execucao."
          >
            <ol className="space-y-3">
              {result.recommendedActions.map((action, index) => (
                <li key={`${action}-${index}`} className="flex gap-3 rounded-2xl bg-surface-low px-4 py-4">
                  <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary-container text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <span className="text-sm text-on-surface">{action}</span>
                </li>
              ))}
            </ol>
          </SectionCard>
        </div>
      ) : null}
    </div>
  );
}
