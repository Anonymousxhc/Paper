'use client';
import { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { PageShell } from '@/components/PageShell';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Price } from '@/components/Price';
import { Plus, Trash2, Search, X } from 'lucide-react';
import { OrderTicket } from '@/components/OrderTicket';
import type { Tick } from '@akatsukix/shared';

interface Watchlist {
  id: string;
  name: string;
  items: Array<{
    id: string;
    symbol: {
      id: string;
      fyersSymbol: string;
      tradingSymbol: string;
      name: string;
      exchange: string;
      segment: string;
    };
  }>;
}

export default function WatchlistPage() {
  const qc = useQueryClient();
  const [searchQ, setSearchQ] = useState('');
  const [ticket, setTicket] = useState<{ fyersSymbol: string; tradingSymbol: string; exchange: string; segment: string; ltp: number; side: 'BUY' | 'SELL' } | null>(null);
  const [ticks, setTicks] = useState<Record<string, Tick>>({});

  const { data: lists = [] } = useQuery({
    queryKey: ['watchlists'],
    queryFn: async () => (await api.get('/watchlists')).data as Watchlist[],
  });

  const createWl = useMutation({
    mutationFn: async () => (await api.post('/watchlists', { name: `List ${(lists.length ?? 0) + 1}` })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['watchlists'] }),
  });

  const addItem = useMutation({
    mutationFn: async ({ id, symbol, exchange }: { id: string; symbol: string; exchange: string }) =>
      (await api.post(`/watchlists/${id}/items`, { symbol, exchange })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['watchlists'] }),
  });

  const removeItem = useMutation({
    mutationFn: async ({ id, itemId }: { id: string; itemId: string }) =>
      (await api.delete(`/watchlists/${id}/items/${itemId}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['watchlists'] }),
  });

  const activeList = lists[0];
  const fyersSymbols = useMemo(
    () => activeList?.items.map((i) => i.symbol.fyersSymbol) ?? [],
    [activeList],
  );

  // Live ticks
  useEffect(() => {
    if (fyersSymbols.length === 0) return;
    const socket = getSocket();
    socket.emit('subscribe', fyersSymbols);
    const onTick = (t: Tick) => setTicks((prev) => ({ ...prev, [t.symbol]: t }));
    socket.on('tick', onTick);
    return () => {
      socket.emit('unsubscribe', fyersSymbols);
      socket.off('tick', onTick);
    };
  }, [fyersSymbols]);

  const { data: searchResults = [] } = useQuery({
    queryKey: ['search', searchQ],
    queryFn: async () =>
      (await api.get(`/symbols/search`, { params: { q: searchQ } })).data as Array<{
        id: string;
        tradingSymbol: string;
        name: string;
        exchange: string;
        segment: string;
        fyersSymbol: string;
      }>,
    enabled: searchQ.length > 0,
  });

  return (
    <PageShell title="Watchlist">
      <div className="px-4 space-y-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-kite-muted" />
          <input
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Search equity, F&O, commodities..."
            className="h-11 w-full rounded-md border border-kite-border bg-white pl-9 pr-3 text-sm outline-none focus:border-kite-blue focus:ring-2 focus:ring-kite-blue-soft"
          />
          {searchQ && (
            <button
              onClick={() => setSearchQ('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-kite-muted hover:bg-kite-blue-soft"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {searchQ && (
          <Card className="max-h-72 overflow-y-auto">
            {searchResults.length === 0 ? (
              <div className="p-4 text-center text-sm text-kite-muted">No matches.</div>
            ) : (
              searchResults.map((s) => (
                <button
                  key={s.id}
                  className="flex w-full items-center justify-between border-b border-kite-border px-4 py-2.5 text-left last:border-b-0 hover:bg-kite-blue-soft/40"
                  onClick={() => {
                    if (!activeList) return;
                    addItem.mutate({ id: activeList.id, symbol: s.tradingSymbol, exchange: s.exchange });
                    setSearchQ('');
                  }}
                >
                  <div>
                    <div className="text-sm font-medium">{s.tradingSymbol}</div>
                    <div className="text-xs text-kite-muted">{s.name}</div>
                  </div>
                  <span className="text-[10px] font-medium uppercase text-kite-muted">
                    {s.exchange}
                  </span>
                </button>
              ))
            )}
          </Card>
        )}

        {lists.length === 0 ? (
          <Card className="p-6 text-center">
            <p className="mb-4 text-sm text-kite-muted">
              You don&apos;t have any watchlists yet.
            </p>
            <Button onClick={() => createWl.mutate()} loading={createWl.isPending}>
              <Plus size={16} /> Create a watchlist
            </Button>
          </Card>
        ) : (
          activeList && (
            <Card>
              <div className="flex items-center justify-between border-b border-kite-border px-4 py-3">
                <span className="text-sm font-semibold">{activeList.name}</span>
                <span className="text-xs text-kite-muted">{activeList.items.length} symbols</span>
              </div>
              <AnimatePresence mode="popLayout">
                {activeList.items.length === 0 ? (
                  <div className="p-6 text-center text-sm text-kite-muted">
                    Search above to add symbols.
                  </div>
                ) : (
                  activeList.items.map((it) => {
                    const tick = ticks[it.symbol.fyersSymbol];
                    const ltp = tick?.ltp ?? 0;
                    return (
                      <motion.div
                        key={it.id}
                        layout
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="group flex items-center justify-between border-b border-kite-border px-4 py-3 last:border-b-0"
                      >
                        <div>
                          <div className="text-sm font-medium">{it.symbol.tradingSymbol}</div>
                          <div className="text-xs text-kite-muted">
                            {it.symbol.exchange} · {it.symbol.name}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Price value={ltp} change={tick?.ch ?? 0} changePct={tick?.chp ?? 0} />
                          <div className="ml-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                            <Button
                              size="sm"
                              variant="buy"
                              onClick={() =>
                                setTicket({
                                  fyersSymbol: it.symbol.fyersSymbol,
                                  tradingSymbol: it.symbol.tradingSymbol,
                                  exchange: it.symbol.exchange,
                                  segment: it.symbol.segment,
                                  ltp,
                                  side: 'BUY',
                                })
                              }
                            >
                              B
                            </Button>
                            <Button
                              size="sm"
                              variant="sell"
                              onClick={() =>
                                setTicket({
                                  fyersSymbol: it.symbol.fyersSymbol,
                                  tradingSymbol: it.symbol.tradingSymbol,
                                  exchange: it.symbol.exchange,
                                  segment: it.symbol.segment,
                                  ltp,
                                  side: 'SELL',
                                })
                              }
                            >
                              S
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                removeItem.mutate({ id: activeList.id, itemId: it.id })
                              }
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </AnimatePresence>
            </Card>
          )
        )}
      </div>

      {ticket && (
        <OrderTicket
          {...ticket}
          onClose={() => setTicket(null)}
          onPlaced={() => {
            setTicket(null);
            qc.invalidateQueries({ queryKey: ['orders'] });
          }}
        />
      )}
    </PageShell>
  );
}
