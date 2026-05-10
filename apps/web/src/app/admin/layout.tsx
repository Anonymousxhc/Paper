'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/store/auth';
import { cn } from '@/lib/cn';
import { Users, LayoutDashboard, Megaphone, Flag, ScrollText, LogOut, Settings } from 'lucide-react';

const nav = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/flags', label: 'Feature flags', icon: Flag },
  { href: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/admin/audit', label: 'Audit log', icon: ScrollText },
  { href: '/admin/fyers', label: 'Fyers', icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { token, user, logout } = useAuth();
  const pathname = usePathname();

  useEffect(() => {
    if (!token || !user) router.replace('/login');
    else if (user.role === 'USER') router.replace('/app');
  }, [token, user, router]);

  if (!token || !user || user.role === 'USER') return null;

  return (
    <div className="flex min-h-screen bg-kite-bg">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-kite-border bg-white md:flex">
        <div className="border-b border-kite-border px-5 py-4">
          <div className="text-lg font-bold text-kite-blue">AkatsukiX</div>
          <div className="text-[11px] text-kite-muted">Admin panel</div>
        </div>
        <nav className="flex-1 p-3 text-sm">
          {nav.map((n) => {
            const active = pathname === n.href || pathname.startsWith(`${n.href}/`);
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  'mb-1 flex items-center gap-2 rounded-md px-3 py-2 transition-colors',
                  active
                    ? 'bg-kite-blue-soft text-kite-blue font-medium'
                    : 'text-kite-muted hover:bg-kite-blue-soft/60',
                )}
              >
                <Icon size={16} />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-kite-border p-3 text-xs">
          <div className="mb-2 px-2 text-kite-muted">Signed in as</div>
          <div className="px-2 font-medium">{user.email}</div>
          <button
            onClick={() => {
              logout();
              router.replace('/login');
            }}
            className="mt-3 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-kite-muted hover:bg-red-50 hover:text-kite-sell"
          >
            <LogOut size={14} /> Log out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
