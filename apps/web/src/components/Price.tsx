'use client';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { formatInr, formatPct } from '@/lib/format';

interface Props {
  value: number;
  change?: number;
  changePct?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Price({ value, change = 0, changePct = 0, size = 'md', className }: Props) {
  const prev = useRef(value);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);

  useEffect(() => {
    if (value > prev.current) setFlash('up');
    else if (value < prev.current) setFlash('down');
    prev.current = value;
    if (flash) {
      const t = setTimeout(() => setFlash(null), 500);
      return () => clearTimeout(t);
    }
  }, [value, flash]);

  const pos = change >= 0;
  return (
    <div className={cn('flex flex-col items-end', className)}>
      <span
        className={cn(
          'tabular-nums font-semibold transition-colors',
          size === 'sm' && 'text-sm',
          size === 'md' && 'text-base',
          size === 'lg' && 'text-xl',
          flash === 'up' && 'animate-pulse-green',
          flash === 'down' && 'animate-pulse-red',
          pos ? 'text-kite-green' : 'text-kite-sell',
        )}
      >
        {formatInr(value, { paise: true })}
      </span>
      <span
        className={cn(
          'text-xs tabular-nums',
          pos ? 'text-kite-green' : 'text-kite-sell',
        )}
      >
        {pos ? '+' : ''}
        {change.toFixed(2)} ({formatPct(changePct)})
      </span>
    </div>
  );
}
