'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Home, Eye, ListOrdered, Briefcase, User } from 'lucide-react';
import { cn } from '@/lib/cn';

const items = [
  { href: '/app', label: 'Home', icon: Home, match: /^\/app$/ },
  { href: '/app/watchlist', label: 'Watchlist', icon: Eye, match: /^\/app\/watchlist/ },
  { href: '/app/orders', label: 'Orders', icon: ListOrdered, match: /^\/app\/orders/ },
  { href: '/app/portfolio', label: 'Portfolio', icon: Briefcase, match: /^\/app\/portfolio/ },
  { href: '/app/profile', label: 'Profile', icon: User, match: /^\/app\/profile/ },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-kite-border bg-white shadow-bottom md:static md:border-t-0 md:shadow-none">
      <ul className="mx-auto flex max-w-3xl items-stretch justify-between md:hidden">
        {items.map((it) => {
          const Icon = it.icon;
          const active = it.match.test(pathname);
          return (
            <li key={it.href} className="flex-1">
              <Link
                href={it.href}
                className={cn(
                  'relative flex flex-col items-center gap-0.5 py-2 text-[11px] transition-colors',
                  active ? 'text-kite-blue' : 'text-kite-muted',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute top-0 h-0.5 w-8 rounded-b-full bg-kite-blue"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <Icon size={20} strokeWidth={active ? 2.4 : 2} />
                <span className={cn(active && 'font-semibold')}>{it.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
