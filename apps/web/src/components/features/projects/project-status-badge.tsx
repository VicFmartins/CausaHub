import { ProjectStatus } from '@causahub/shared-types';
import { Badge } from '@/components/ui/badge';

const STATUS_LABELS: Record<
  ProjectStatus,
  { label: string; variant: 'default' | 'secondary' | 'outline' | 'warning' | 'success' }
> = {
  PLANNING: { label: 'Planejamento', variant: 'secondary' },
  ACTIVE: { label: 'Ativo', variant: 'success' },
  COMPLETED: { label: 'Concluido', variant: 'outline' },
  CANCELLED: { label: 'Cancelado', variant: 'warning' },
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const metadata = STATUS_LABELS[status] ?? { label: status, variant: 'outline' as const };
  return <Badge variant={metadata.variant}>{metadata.label}</Badge>;
}

export { STATUS_LABELS };
