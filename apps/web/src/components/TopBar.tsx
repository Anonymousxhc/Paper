'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Search, LogOut } from 'lucide-react';
import { useAuth } from '@/store/auth';
import { motion } from 'framer-motion';

export function TopBar({ title = 'AkatsukiX' }: { title?: string }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="sticky top-0 z-20 border-b border-kite-border bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70"
    >
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
        <h1 className="text-base font-bold tracking-tight text-kite-blue">{title}</h1>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/app/watchlist"
            aria-label="Search"
            className="rounded-full p-2 text-kite-muted hover:bg-kite-blue-soft hover:text-kite-blue"
          >
            <Search size={18} />
          </Link>
          <button
            aria-label="Notifications"
            className="rounded-full p-2 text-kite-muted hover:bg-kite-blue-soft hover:text-kite-blue"
          >
            <Bell size={18} />
          </button>
          {user && (
            <button
              aria-label="Log out"
              onClick={() => {
                logout();
                router.replace('/login');
              }}
              className="rounded-full p-2 text-kite-muted hover:bg-red-50 hover:text-kite-sell"
            >
              <LogOut size={18} />
            </button>
          )}
        </div>
      </div>
    </motion.header>
  );
}
