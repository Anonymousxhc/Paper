'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { api } from '@/lib/api';
import { PageShell } from '@/components/PageShell';
import { Card } from '@/components/Card';
import { formatInr } from '@/lib/format';
import { cn } from '@/lib/cn';

type Tab = 'holdings' | 'positions' | 'funds';

export default function PortfolioPage() {
  const [tab, setTab] = useState<Tab>('holdings');

  const { data: holdings = [] } = useQuery({
    queryKey: ['holdings'],
    queryFn: async () => (await api.get('/portfolio/holdings')).data as Array<{
      id: string;
      tradingSymbol: string;
      exchange: string;
      quantity: number;
      avgPrice: string;
    }>,
    enabled: tab === 'holdings',
    refetchInterval: 4000,
  });

  const { data: positions = [] } = useQuery({
    queryKey: ['positions'],
    queryFn: async () => (await api.get('/portfolio/positions')).data as Array<{
      id: string;
      tradingSymbol: string;
      exchange: string;
      product: string;
      netQty: number;
      avgPrice: string;
      realizedPnl: string;
    }>,
    enabled: tab === 'positions',
    refetchInterval: 4000,
  });

  const { data: funds } = useQuery({
    queryKey: ['funds'],
    queryFn: async () => (await api.get('/portfolio/funds')).data as {
      portfolio: { cashBalance: string; startingCash: string };
      transactions: Array<{
        id: string;
        type: string;
        amount: string;
        balanceAfter: string;
        description: string;
        createdAt: string;
      }>;
    },
    enabled: tab === 'funds',
  });

  return (
    <PageShell title="Portfolio">
      <div className="mx-4 mb-3 flex gap-1 rounded-lg bg-white p-1 shadow-card">
        {(['holdings', 'positions', 'funds'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'relative flex-1 rounded-md py-2 text-xs font-medium capitalize',
              tab === t ? 'text-white' : 'text-kite-muted',
            )}
          >
            {tab === t && (
              <motion.span
                layoutId="portfolio-pill"
                className="absolute inset-0 rounded-md bg-kite-blue"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>

      <div className="space-y-2 px-4">
        {tab === 'holdings' && holdings.length === 0 && (
          <Card className="p-6 text-center text-sm text-kite-muted">No holdings yet.</Card>
        )}
        {tab === 'holdings' &&
          holdings.map((h) => (
            <Card key={h.id} className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">{h.tradingSymbol}</div>
                  <div className="text-xs text-kite-muted">
                    {h.exchange} · Qty {h.quantity} · Avg {formatInr(Number(h.avgPrice))}
                  </div>
                </div>
                <span className="rounded bg-kite-blue-soft px-2 py-0.5 text-[10px] font-semibold text-kite-blue">
                  CNC
                </span>
              </div>
            </Card>
          ))}

        {tab === 'positions' && positions.length === 0 && (
          <Card className="p-6 text-center text-sm text-kite-muted">No open positions.</Card>
        )}
        {tab === 'positions' &&
          positions.map((p) => (
            <Card key={p.id} className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">{p.tradingSymbol}</div>
                  <div className="text-xs text-kite-muted">
                    {p.exchange} · {p.product} · Net {p.netQty} · Avg{' '}
                    {formatInr(Number(p.avgPrice))}
                  </div>
                </div>
                <div
                  className={cn(
                    'text-sm font-semibold tabular-nums',
                    Number(p.realizedPnl) >= 0 ? 'text-kite-green' : 'text-kite-sell',
                  )}
                >
                  {formatInr(Number(p.realizedPnl))}
                </div>
              </div>
            </Card>
          ))}

        {tab === 'funds' && funds && (
          <>
            <Card className="p-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-kite-muted">Available cash</div>
                  <div className="text-lg font-bold">
                    {formatInr(Number(funds.portfolio.cashBalance))}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-kite-muted">Starting cash</div>
                  <div className="text-lg font-bold">
                    {formatInr(Number(funds.portfolio.startingCash))}
                  </div>
                </div>
              </div>
            </Card>
            <div className="pt-2 text-xs font-semibold text-kite-muted">Recent transactions</div>
            {funds.transactions.length === 0 && (
              <Card className="p-4 text-center text-sm text-kite-muted">No transactions.</Card>
            )}
            {funds.transactions.map((t) => (
              <Card key={t.id} className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm">{t.description || t.type}</div>
                    <div className="text-xs text-kite-muted">
                      {new Date(t.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div
                    className={cn(
                      'text-sm font-semibold tabular-nums',
                      Number(t.amount) >= 0 ? 'text-kite-green' : 'text-kite-sell',
                    )}
                  >
                    {Number(t.amount) >= 0 ? '+' : ''}
                    {formatInr(Number(t.amount))}
                  </div>
                </div>
              </Card>
            ))}
          </>
        )}
      </div>
    </PageShell>
  );
}
