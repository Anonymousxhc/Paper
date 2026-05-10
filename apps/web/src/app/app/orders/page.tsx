'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '@/lib/api';
import { PageShell } from '@/components/PageShell';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { formatInr } from '@/lib/format';
import { cn } from '@/lib/cn';
import { XCircle } from 'lucide-react';

type Tab = 'open' | 'executed' | 'trades';

export default function OrdersPage() {
  const [tab, setTab] = useState<Tab>('open');
  const qc = useQueryClient();

  const { data: orders = [] } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => (await api.get('/orders')).data as Array<{
      id: string;
      tradingSymbol: string;
      exchange: string;
      side: 'BUY' | 'SELL';
      type: string;
      quantity: number;
      price: string | null;
      avgFillPrice: string | null;
      status: string;
      placedAt: string;
    }>,
    refetchInterval: 3000,
  });

  const { data: trades = [] } = useQuery({
    queryKey: ['trades'],
    queryFn: async () => (await api.get('/orders/trades')).data as Array<{
      id: string;
      tradingSymbol: string;
      side: 'BUY' | 'SELL';
      quantity: number;
      price: string;
      executedAt: string;
    }>,
    refetchInterval: 3000,
    enabled: tab === 'trades',
  });

  const cancel = useMutation({
    mutationFn: async (id: string) => (await api.delete(`/orders/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });

  const open = orders.filter((o) => ['OPEN', 'PENDING', 'PARTIAL'].includes(o.status));
  const executed = orders.filter((o) => !['OPEN', 'PENDING', 'PARTIAL'].includes(o.status));

  return (
    <PageShell title="Orders">
      <div className="mx-4 mb-3 flex gap-1 rounded-lg bg-white p-1 shadow-card">
        {(['open', 'executed', 'trades'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'relative flex-1 rounded-md py-2 text-xs font-medium capitalize',
              tab === t ? 'text-white' : 'text-kite-muted hover:text-kite-text',
            )}
          >
            {tab === t && (
              <motion.span
                layoutId="tab-pill"
                className="absolute inset-0 rounded-md bg-kite-blue"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>

      <div className="space-y-2 px-4">
        <AnimatePresence mode="popLayout">
          {tab === 'open' && open.length === 0 && <Empty label="No open orders." />}
          {tab === 'executed' && executed.length === 0 && <Empty label="No executed orders yet." />}
          {tab === 'trades' && trades.length === 0 && <Empty label="No trades yet." />}

          {tab === 'open' &&
            open.map((o) => (
              <motion.div key={o.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Card className="p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                            o.side === 'BUY'
                              ? 'bg-kite-blue-soft text-kite-blue'
                              : 'bg-red-50 text-kite-sell',
                          )}
                        >
                          {o.side}
                        </span>
                        <span className="font-medium">{o.tradingSymbol}</span>
                        <span className="text-xs text-kite-muted">· {o.exchange}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-kite-muted">
                        {o.type} · qty {o.quantity}
                        {o.price && ` · ${formatInr(Number(o.price))}`}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => cancel.mutate(o.id)}
                      loading={cancel.isPending && cancel.variables === o.id}
                    >
                      <XCircle size={14} /> Cancel
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}

          {tab === 'executed' &&
            executed.map((o) => (
              <motion.div key={o.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Card className="p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                            o.side === 'BUY'
                              ? 'bg-kite-blue-soft text-kite-blue'
                              : 'bg-red-50 text-kite-sell',
                          )}
                        >
                          {o.side}
                        </span>
                        <span className="font-medium">{o.tradingSymbol}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-kite-muted">
                        {o.status} · qty {o.quantity}
                        {o.avgFillPrice && ` @ ${formatInr(Number(o.avgFillPrice))}`}
                      </div>
                    </div>
                    <div className="text-[11px] text-kite-muted">
                      {new Date(o.placedAt).toLocaleTimeString()}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}

          {tab === 'trades' &&
            trades.map((t) => (
              <motion.div key={t.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Card className="p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                            t.side === 'BUY'
                              ? 'bg-kite-blue-soft text-kite-blue'
                              : 'bg-red-50 text-kite-sell',
                          )}
                        >
                          {t.side}
                        </span>
                        <span className="font-medium">{t.tradingSymbol}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-kite-muted">
                        qty {t.quantity} @ {formatInr(Number(t.price))}
                      </div>
                    </div>
                    <div className="text-[11px] text-kite-muted">
                      {new Date(t.executedAt).toLocaleTimeString()}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
        </AnimatePresence>
      </div>
    </PageShell>
  );
}

function Empty({ label }: { label: string }) {
  return (
    <Card className="p-8 text-center text-sm text-kite-muted">{label}</Card>
  );
}
