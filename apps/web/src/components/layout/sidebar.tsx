'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  FileText,
  FolderOpen,
  HandHeart,
  Heart,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Organization } from '@causahub/shared-types';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { useOrganizationStore } from '@/store/organization.store';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/organizations', label: 'Organizations', icon: Building2 },
  { href: '/projects', label: 'Projetos', icon: FolderOpen },
  { href: '/donors', label: 'Doadores', icon: HandHeart },
  { href: '/edital-ai', label: 'Edital AI', icon: FileText },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const logout = useAuthStore((state) => state.logout);
  const activeOrganizationId = useOrganizationStore((state) => state.activeOrganizationId);

  const organizationsQuery = useQuery({
    queryKey: ['organizations', 'sidebar'],
    queryFn: () =>
      api.get<Organization[]>('/organizations').then((response) => response.data),
  });

  const activeOrganization =
    organizationsQuery.data?.find((organization) => organization.id === activeOrganizationId) ??
    organizationsQuery.data?.[0];

  return (
    <aside className="hidden min-h-screen w-72 flex-col bg-slate-100/95 px-5 py-6 lg:flex">
      <div className="flex h-full flex-col rounded-[1.75rem] bg-slate-100/80 p-4">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-container text-primary-foreground shadow-[0_12px_24px_rgba(15,23,42,0.16)]">
            <Heart className="h-5 w-5" />
          </div>
          <div>
            <span className="block font-headline text-lg font-black tracking-tight text-slate-900">
              CausaHub
            </span>
            <span className="text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-slate-500">
              Social impact ERP
            </span>
          </div>
        </div>

        <div className="mb-8 rounded-2xl bg-white px-4 py-4 shadow-[0_16px_30px_rgba(15,23,42,0.06)]">
          <p className="text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-slate-500">
            Workspace ativo
          </p>
          <p className="mt-2 font-headline text-base font-bold text-slate-900">
            {activeOrganization?.name ?? 'Sem organizacao'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {activeOrganization
              ? `${activeOrganization.memberCount} membros`
              : 'Crie uma organizacao para comecar'}
          </p>
          <Button asChild size="sm" className="mt-4 w-full">
            <Link href="/organizations">
              <Plus className="h-4 w-4" />
              Gerenciar organizations
            </Link>
          </Button>
        </div>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all',
                  active
                    ? 'border-l-2 border-primary bg-white text-blue-600 shadow-sm'
                    : 'text-slate-500 hover:bg-slate-200/70 hover:translate-x-1 hover:text-slate-900',
                )}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-8 border-t border-slate-200/70 pt-6">
          <Link
            href="/settings"
            className={cn(
              'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-500 transition-all hover:bg-slate-200/70 hover:text-slate-900',
              pathname === '/settings' && 'bg-white text-blue-600 shadow-sm',
            )}
          >
            <Settings className="h-4 w-4" />
            Settings
          </Link>
          <button
            onClick={async () => {
              try {
                await api.post('/auth/logout');
              } catch {
                // Client-side logout still clears the session if the backend token is already invalid.
              }
              logout();
              router.replace('/login');
            }}
            className="mt-1 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-700 transition-all hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </div>
      </div>
    </aside>
  );
}
