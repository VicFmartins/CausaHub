import { AuthGuard } from '@/components/auth/auth-guard';
import { Header } from '@/components/layout/header';
import { MobileNav } from '@/components/layout/mobile-nav';
import { Sidebar } from '@/components/layout/sidebar';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-surface">
        <Sidebar />
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <Header />
          <main className="flex-1 overflow-y-auto px-5 py-6 md:px-8 md:py-8">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-10">
              <MobileNav />
              {children}
            </div>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
