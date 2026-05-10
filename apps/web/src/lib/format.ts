/** ₹-formatted Indian rupees with lakh/crore grouping. */
export function formatInr(n: number, opts: { paise?: boolean } = {}): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  const fmt = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: opts.paise === false ? 0 : 2,
    minimumFractionDigits: opts.paise === false ? 0 : 2,
  });
  return `${sign}₹${fmt.format(abs)}`;
}

export function formatPct(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const s = (n >= 0 ? '+' : '') + n.toFixed(2) + '%';
  return s;
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n);
}
