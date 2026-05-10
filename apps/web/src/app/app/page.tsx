'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';
import { PageShell } from '@/components/PageShell';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { formatInr, formatPct } from '@/lib/format';
import { ArrowUpRight, Eye, Wallet, Briefcase } from 'lucide-react';

export default function Dashboard() {
  const user = useAuth((s) => s.user);
  const { data: summary } = useQuery({
    queryKey: ['portfolio-summary'],
    queryFn: async () => (await api.get('/portfolio/summary')).data as {
      cashBalance: number;
      startingCash: number;
      invested: number;
      realizedPnl: number;
      holdingsCount: number;
      positionsCount: number;
    },
  });

  const equity = summary ? summary.cashBalance + summary.invested + summary.realizedPnl : 0;
  const returnPct = summary && summary.startingCash > 0
    ? (equity / summary.startingCash - 1) * 100
    : 0;

  return (
    <PageShell title="AkatsukiX">
      <div className="px-4 space-y-4">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <div className="text-xs text-kite-muted">Welcome back</div>
            <div className="text-lg font-semibold">{user?.name ?? ''}</div>
          </div>
          <span className="rounded-full bg-kite-blue-soft px-2 py-0.5 text-xs font-medium text-kite-blue">
            {user?.plan ?? 'FREE'} plan
          </span>
        </motion.div>

        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-kite-blue to-kite-blue-dark p-5 text-white">
            <div className="text-xs opacity-80">Total equity</div>
            <div className="text-3xl font-bold tabular-nums">{formatInr(equity)}</div>
            <div className="mt-1 inline-flex items-center gap-1 text-xs opacity-90">
              <ArrowUpRight size={14} /> {formatPct(returnPct)} since start
            </div>
          </div>
          <div className="grid grid-cols-3 divide-x divide-kite-border text-center">
            <Stat label="Cash" value={formatInr(summary?.cashBalance ?? 0)} />
            <Stat label="Invested" value={formatInr(summary?.invested ?? 0)} />
            <Stat
              label="Realized P&L"
              value={formatInr(summary?.realizedPnl ?? 0)}
              positive={summary && summary.realizedPnl >= 0}
            />
          </div>
        </Card>

        <div className="grid grid-cols-3 gap-3">
          <QuickAction href="/app/watchlist" icon={<Eye size={18} />} label="Watchlist" />
          <QuickAction href="/app/orders" icon={<Briefcase size={18} />} label="Orders" />
          <QuickAction href="/app/portfolio" icon={<Wallet size={18} />} label="Portfolio" />
        </div>

        <Card className="p-4">
          <h3 className="mb-2 font-semibold">Leaderboard</h3>
          <p className="mb-3 text-sm text-kite-muted">
            See how your returns compare to the rest of AkatsukiX.
          </p>
          <Link href="/app/leaderboard">
            <Button variant="outline" fullWidth>
              Open leaderboard
            </Button>
          </Link>
        </Card>
      </div>
    </PageShell>
  );
}

function Stat({ label, value, positive }: { label: string; value: string; positive?: boolean }) {
  return (
    <div className="p-3">
      <div className="text-[11px] uppercase tracking-wide text-kite-muted">{label}</div>
      <div
        className={`text-sm font-semibold tabular-nums ${
          positive === undefined ? '' : positive ? 'text-kite-green' : 'text-kite-sell'
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function QuickAction({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center gap-2 rounded-xl border border-kite-border bg-white p-4 shadow-card transition-all hover:border-kite-blue hover:text-kite-blue"
    >
      <div className="rounded-full bg-kite-blue-soft p-2 text-kite-blue">{icon}</div>
      <span className="text-xs font-medium">{label}</span>
    </Link>
  );
}
