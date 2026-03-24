'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyField: keyof T;
  page?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  emptyMessage?: string;
  isLoading?: boolean;
}

function TableSkeleton({ cols }: { cols: number }) {
  return (
    <>
      {Array.from({ length: 5 }).map((_, index) => (
        <tr key={index}>
          {Array.from({ length: cols }).map((_, columnIndex) => (
            <td key={columnIndex} className="px-5 py-4">
              <div className="skeleton h-4 w-full rounded-full" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function DataTable<T extends object>({
  columns,
  data,
  keyField,
  page = 1,
  totalPages = 1,
  onPageChange,
  emptyMessage = 'Nenhum registro encontrado.',
  isLoading = false,
}: DataTableProps<T>) {
  return (
    <div className="overflow-hidden rounded-[1.5rem] bg-surface-lowest shadow-[0_20px_40px_rgba(15,23,42,0.03)]">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-surface-high/60">
            <tr>
              {columns.map((column) => (
                <th
                  key={String(column.key)}
                  className={cn(
                    'px-5 py-4 text-left text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-on-surface-variant',
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <TableSkeleton cols={columns.length} />
            ) : data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-5 py-16 text-center text-sm text-on-surface-variant"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row) => (
                <tr
                  key={String(row[keyField] as React.Key)}
                  className="border-t border-outline-variant/10 transition-colors hover:bg-surface-low/80"
                >
                  {columns.map((column) => (
                    <td
                      key={String(column.key)}
                      className={cn('px-5 py-4 align-middle text-on-surface', column.className)}
                    >
                      {column.render
                        ? column.render(row)
                        : String(row[column.key as keyof T] ?? '-')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-outline-variant/10 px-5 py-4">
          <p className="text-xs text-on-surface-variant">
            Pagina {page} de {totalPages}
          </p>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9"
              disabled={page <= 1}
              onClick={() => onPageChange?.(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9"
              disabled={page >= totalPages}
              onClick={() => onPageChange?.(page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
