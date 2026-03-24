'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Building2, ChevronDown, Search } from 'lucide-react';
import { Organization } from '@causahub/shared-types';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { useOrganizationStore } from '@/store/organization.store';

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': {
    title: 'CausaHub',
    subtitle: 'Operational overview',
  },
  '/organizations': {
    title: 'Organizations',
    subtitle: 'Workspace and tenant management',
  },
  '/projects': {
    title: 'Projects',
    subtitle: 'Portfolio and delivery tracking',
  },
  '/donors': {
    title: 'Donors',
    subtitle: 'Relationship and fundraising intelligence',
  },
  '/edital-ai': {
    title: 'Edital AI',
    subtitle: 'Funding opportunity analysis',
  },
  '/edital': {
    title: 'Edital AI',
    subtitle: 'Funding opportunity analysis',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Session and platform preferences',
  },
};

interface HeaderProps {
  title?: string;
}

export function Header({ title }: HeaderProps) {
  const user = useAuthStore((s) => s.user);
  const pathname = usePathname();
  const activeOrganizationId = useOrganizationStore((state) => state.activeOrganizationId);
  const setActiveOrganizationId = useOrganizationStore(
    (state) => state.setActiveOrganizationId,
  );
  const hydrateOrganizationId = useOrganizationStore((state) => state.hydrateOrganizationId);

  const organizationsQuery = useQuery({
    queryKey: ['organizations', 'header'],
    queryFn: () =>
      api.get<Organization[]>('/organizations').then((response) => response.data),
  });

  useEffect(() => {
    hydrateOrganizationId();
  }, [hydrateOrganizationId]);

  useEffect(() => {
    if (!organizationsQuery.data?.length) {
      return;
    }

    const currentExists = organizationsQuery.data.some(
      (organization) => organization.id === activeOrganizationId,
    );

    if (!activeOrganizationId || !currentExists) {
      setActiveOrganizationId(organizationsQuery.data[0].id);
    }
  }, [activeOrganizationId, organizationsQuery.data, setActiveOrganizationId]);

  const matchedRoute =
    Object.keys(PAGE_META).find((route) => pathname === route || pathname.startsWith(`${route}/`)) ??
    '/dashboard';
  const pageMeta = PAGE_META[matchedRoute];

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/40 bg-slate-50/80 px-5 backdrop-blur-xl md:px-8">
      <div className="flex items-center gap-4">
        <div>
          <p className="text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-on-surface-variant/75">
            {pageMeta?.subtitle ?? title ?? 'Workspace'}
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
            {title ?? pageMeta?.title ?? 'CausaHub'}
          </h1>
        </div>
      </div>

      <div className="ml-6 flex items-center gap-3">
        <div className="hidden items-center gap-3 rounded-full bg-surface-low px-4 py-2 text-sm text-on-surface-variant shadow-sm md:flex">
          <Search className="h-4 w-4" />
          <span>ERP seguro, multi-tenant e conectado ao backend real</span>
        </div>

        <div className="hidden sm:block">
          <div className="relative">
            <Building2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              className="h-11 min-w-[230px] appearance-none rounded-full border border-outline-variant/25 bg-white pl-11 pr-10 text-sm font-medium text-slate-900 shadow-sm outline-none transition-all focus:border-secondary focus:ring-4 focus:ring-secondary/10"
              value={activeOrganizationId ?? ''}
              onChange={(event) => setActiveOrganizationId(event.target.value || null)}
              disabled={!organizationsQuery.data?.length}
            >
              {(organizationsQuery.data ?? []).map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          </div>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary-container text-sm font-semibold text-white shadow-sm">
          {user?.name?.[0]?.toUpperCase() ?? 'U'}
        </div>
        <div className="hidden text-right md:block">
          <p className="text-sm font-semibold text-slate-900">{user?.name ?? 'Usuario'}</p>
          <p className="text-xs text-on-surface-variant">{user?.email ?? ''}</p>
        </div>
      </div>
    </header>
  );
}
