'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PageShell } from '@/components/PageShell';
import { Card } from '@/components/Card';
import { formatInr, formatPct } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Trophy } from 'lucide-react';

export default function LeaderboardPage() {
  const { data = [] } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: async () => (await api.get('/leaderboard')).data as Array<{
      userId: string;
      name: string;
      equity: number;
      returnPct: number;
    }>,
    refetchInterval: 30000,
  });

  return (
    <PageShell title="Leaderboard">
      <div className="space-y-2 px-4">
        {data.length === 0 && (
          <Card className="p-6 text-center text-sm text-kite-muted">
            The leaderboard is empty right now.
          </Card>
        )}
        {data.map((row, idx) => (
          <Card key={row.userId} className="flex items-center gap-3 p-3">
            <div
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold',
                idx === 0 && 'bg-yellow-100 text-yellow-700',
                idx === 1 && 'bg-gray-100 text-gray-700',
                idx === 2 && 'bg-orange-100 text-orange-700',
                idx > 2 && 'bg-kite-blue-soft text-kite-blue',
              )}
            >
              {idx < 3 ? <Trophy size={14} /> : idx + 1}
            </div>
            <div className="flex-1">
              <div className="text-sm font-medium">{row.name}</div>
              <div className="text-xs text-kite-muted">{formatInr(row.equity)}</div>
            </div>
            <div
              className={cn(
                'text-sm font-semibold tabular-nums',
                row.returnPct >= 0 ? 'text-kite-green' : 'text-kite-sell',
              )}
            >
              {formatPct(row.returnPct)}
            </div>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
