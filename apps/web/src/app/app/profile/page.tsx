'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';
import { PageShell } from '@/components/PageShell';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { formatInr } from '@/lib/format';
import { CheckCircle2, MessageSquare } from 'lucide-react';

export default function ProfilePage() {
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);

  const { data: limits } = useQuery({
    queryKey: ['limits'],
    queryFn: async () => (await api.get('/users/me/limits')).data as {
      maxVirtualCash: string;
      maxWatchlists: number;
      maxSymbolsPerWatchlist: number;
      maxPortfolios: number;
      portfolioResetPerMonth: number;
    },
  });

  const [telegramUserId, setTelegramUserId] = useState('');
  const [otp, setOtp] = useState('');
  const [linkStage, setLinkStage] = useState<'idle' | 'otp' | 'done'>('idle');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function link() {
    setLoading(true);
    setMsg(null);
    try {
      await api.post('/users/me/telegram/link', { telegramUserId });
      setLinkStage('otp');
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function verify() {
    setLoading(true);
    setMsg(null);
    try {
      const { data } = await api.post('/users/me/telegram/verify', {
        telegramUserId,
        code: otp,
      });
      if (data.verified) setLinkStage('done');
      else setMsg('Invalid OTP.');
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell title="Profile">
      <div className="px-4 space-y-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-kite-blue-soft text-lg font-bold text-kite-blue">
              {user?.name?.[0] ?? '?'}
            </div>
            <div>
              <div className="font-semibold">{user?.name}</div>
              <div className="text-xs text-kite-muted">{user?.email}</div>
            </div>
            <span className="ml-auto rounded-full bg-kite-blue-soft px-2 py-0.5 text-xs font-semibold text-kite-blue">
              {user?.plan}
            </span>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="mb-2 font-semibold">Plan limits</h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Limit label="Virtual cash" value={limits ? formatInr(Number(limits.maxVirtualCash)) : '—'} />
            <Limit label="Watchlists" value={limits?.maxWatchlists ?? '—'} />
            <Limit label="Symbols / wl" value={limits?.maxSymbolsPerWatchlist ?? '—'} />
            <Limit label="Portfolios" value={limits?.maxPortfolios ?? '—'} />
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-2 flex items-center gap-2">
            <MessageSquare size={16} className="text-kite-blue" />
            <h3 className="font-semibold">Telegram</h3>
          </div>
          {user?.telegramVerified ? (
            <div className="flex items-center gap-2 text-sm text-kite-green">
              <CheckCircle2 size={16} /> Linked and verified ({user.telegramUserId})
            </div>
          ) : (
            <>
              <p className="mb-3 text-xs text-kite-muted">
                Link Telegram to receive OTPs, password reset codes, fill notifications and
                announcements. Start @{process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? 'AkatsukiXBot'} on
                Telegram, send /start, paste your ID below.
              </p>
              {linkStage === 'idle' && (
                <div className="space-y-2">
                  <Input
                    label="Telegram user ID"
                    value={telegramUserId}
                    onChange={(e) => setTelegramUserId(e.target.value)}
                    pattern="\\d*"
                    inputMode="numeric"
                  />
                  <Button onClick={link} loading={loading} fullWidth>
                    Send OTP to Telegram
                  </Button>
                </div>
              )}
              {linkStage === 'otp' && (
                <div className="space-y-2">
                  <Input label="6-digit OTP" value={otp} onChange={(e) => setOtp(e.target.value)} />
                  <Button onClick={verify} loading={loading} fullWidth>
                    Verify
                  </Button>
                </div>
              )}
              {linkStage === 'done' && (
                <div className="flex items-center gap-2 text-sm text-kite-green">
                  <CheckCircle2 size={16} /> Telegram linked.
                </div>
              )}
              {msg && (
                <div className="mt-2 rounded-md border border-red-200 bg-red-50 p-2 text-xs text-kite-sell">
                  {msg}
                </div>
              )}
            </>
          )}
        </Card>

        <Button variant="outline" fullWidth onClick={logout}>
          Log out
        </Button>
      </div>
    </PageShell>
  );
}

function Limit({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md bg-kite-bg p-3">
      <div className="text-[11px] uppercase tracking-wide text-kite-muted">{label}</div>
      <div className="text-sm font-semibold">{value}</div>
    </div>
  );
}
