'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '@/lib/api';
import { Button } from './Button';
import { Input } from './Input';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

interface Props {
  fyersSymbol: string;
  tradingSymbol: string;
  exchange: string;
  segment: string;
  ltp: number;
  side: 'BUY' | 'SELL';
  onClose: () => void;
  onPlaced: () => void;
}

/**
 * Kite-style bottom-sheet order ticket.
 * Slides up from the bottom, with BUY (blue) / SELL (red) header.
 */
export function OrderTicket({
  fyersSymbol,
  tradingSymbol,
  exchange,
  segment,
  ltp,
  side: initialSide,
  onClose,
  onPlaced,
}: Props) {
  const [side, setSide] = useState<'BUY' | 'SELL'>(initialSide);
  const [qty, setQty] = useState(1);
  const [type, setType] = useState<'MARKET' | 'LIMIT' | 'SL' | 'SL_M'>('MARKET');
  const [product, setProduct] = useState<'CNC' | 'MIS' | 'NRML'>(
    segment === 'EQ' ? 'CNC' : 'NRML',
  );
  const [price, setPrice] = useState<number>(ltp);
  const [triggerPrice, setTriggerPrice] = useState<number>(ltp);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post('/orders', {
        symbol: fyersSymbol,
        exchange,
        segment,
        side,
        type,
        product,
        variety: 'REGULAR',
        quantity: qty,
        ...(type === 'LIMIT' || type === 'SL' ? { price } : {}),
        ...(type === 'SL' || type === 'SL_M' ? { triggerPrice } : {}),
      });
      onPlaced();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 bg-black/40"
        onClick={onClose}
      >
        <motion.div
          onClick={(e) => e.stopPropagation()}
          initial={{ y: 400 }}
          animate={{ y: 0 }}
          exit={{ y: 400 }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          className="absolute inset-x-0 bottom-0 mx-auto max-w-lg rounded-t-2xl bg-white"
        >
          <div
            className={cn(
              'flex items-center justify-between rounded-t-2xl px-4 py-3 text-white',
              side === 'BUY' ? 'bg-kite-buy' : 'bg-kite-sell',
            )}
          >
            <div>
              <div className="text-xs opacity-80">
                {side} · {exchange}
              </div>
              <div className="font-semibold">{tradingSymbol}</div>
            </div>
            <button onClick={onClose} className="rounded-full p-1.5 hover:bg-white/15">
              <X size={18} />
            </button>
          </div>

          <form onSubmit={submit} className="space-y-3 p-4">
            <div className="flex gap-1 rounded-md bg-kite-bg p-1">
              {(['BUY', 'SELL'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSide(s)}
                  className={cn(
                    'flex-1 rounded py-1.5 text-xs font-medium',
                    side === s
                      ? s === 'BUY'
                        ? 'bg-kite-buy text-white'
                        : 'bg-kite-sell text-white'
                      : 'text-kite-muted',
                  )}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex gap-1 rounded-md bg-kite-bg p-1">
              {(['MARKET', 'LIMIT', 'SL', 'SL_M'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    'flex-1 rounded py-1.5 text-[11px] font-medium',
                    type === t ? 'bg-white text-kite-text shadow-sm' : 'text-kite-muted',
                  )}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Quantity"
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                required
              />
              {(type === 'LIMIT' || type === 'SL') && (
                <Input
                  label="Price"
                  type="number"
                  step="0.05"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  required
                />
              )}
              {(type === 'SL' || type === 'SL_M') && (
                <Input
                  label="Trigger price"
                  type="number"
                  step="0.05"
                  min={0}
                  value={triggerPrice}
                  onChange={(e) => setTriggerPrice(Number(e.target.value))}
                  required
                />
              )}
            </div>

            <div className="flex gap-1 rounded-md bg-kite-bg p-1">
              {(['CNC', 'MIS', 'NRML'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProduct(p)}
                  className={cn(
                    'flex-1 rounded py-1.5 text-[11px] font-medium',
                    product === p ? 'bg-white text-kite-text shadow-sm' : 'text-kite-muted',
                  )}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-md bg-kite-bg p-2 text-xs">
              <span className="text-kite-muted">LTP</span>
              <span className="font-semibold tabular-nums">₹{ltp.toFixed(2)}</span>
            </div>

            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 p-2 text-xs text-kite-sell">
                {error}
              </div>
            )}

            <Button
              type="submit"
              loading={loading}
              fullWidth
              size="lg"
              variant={side === 'BUY' ? 'buy' : 'sell'}
            >
              {side} {tradingSymbol}
            </Button>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
