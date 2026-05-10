'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { api } from '@/lib/api';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { CheckCircle2, MessageSquare } from 'lucide-react';

export default function SignupPage() {
  const router = useRouter();
  const [stage, setStage] = useState<'form' | 'otp' | 'done'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', telegramUserId: '' });
  const [otp, setOtp] = useState('');
  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? 'AkatsukiXBot';

  async function submitSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const body: Record<string, string> = { name: form.name, email: form.email, password: form.password };
      if (form.telegramUserId) body.telegramUserId = form.telegramUserId;
      const { data } = await api.post('/auth/signup', body);
      if (form.telegramUserId && data.telegramOtpSent) {
        setStage('otp');
      } else {
        setStage('done');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function submitOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post('/auth/verify-telegram', {
        telegramUserId: form.telegramUserId,
        code: otp,
      });
      setStage('done');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-kite-bg px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md rounded-2xl border border-kite-border bg-white p-6 shadow-card"
      >
        <Link href="/" className="mb-6 block text-center text-lg font-bold text-kite-blue">
          AkatsukiX
        </Link>

        {stage === 'form' && (
          <>
            <h2 className="mb-1 text-lg font-semibold">Create your account</h2>
            <p className="mb-4 text-sm text-kite-muted">
              Start paper trading Indian markets in seconds.
            </p>

            <div className="mb-4 rounded-lg border border-kite-blue-soft bg-kite-blue-soft/50 p-3 text-xs text-kite-text">
              <div className="mb-1 flex items-center gap-1 font-semibold text-kite-blue">
                <MessageSquare size={14} /> Optional: verify via Telegram
              </div>
              Open{' '}
              <a
                href={`https://t.me/${botUsername}`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold underline"
              >
                @{botUsername}
              </a>{' '}
              and send <code className="rounded bg-white px-1 py-0.5">/start</code>. The bot will
              reply with your Telegram user ID — paste it below.
            </div>

            <form onSubmit={submitSignup} className="space-y-3">
              <Input
                label="Full name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <Input
                label="Email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <Input
                label="Password"
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                hint="At least 8 characters."
              />
              <Input
                label="Telegram user ID (optional)"
                value={form.telegramUserId}
                onChange={(e) => setForm({ ...form, telegramUserId: e.target.value })}
                hint="Paste the numeric ID the bot sent you. You can add this later."
                pattern="\\d*"
                inputMode="numeric"
              />
              {error && (
                <div className="rounded-md border border-red-200 bg-red-50 p-2 text-xs text-kite-sell">
                  {error}
                </div>
              )}
              <Button type="submit" loading={loading} fullWidth size="lg">
                Create account
              </Button>
              <p className="pt-1 text-center text-xs text-kite-muted">
                After signup, an admin will review and approve your account.
              </p>
            </form>
          </>
        )}

        {stage === 'otp' && (
          <>
            <h2 className="mb-1 text-lg font-semibold">Enter the OTP</h2>
            <p className="mb-5 text-sm text-kite-muted">
              We sent a 6-digit code to your Telegram chat with @{botUsername}.
            </p>
            <form onSubmit={submitOtp} className="space-y-3">
              <Input
                label="6-digit OTP"
                required
                maxLength={6}
                pattern="\\d{6}"
                inputMode="numeric"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
              {error && (
                <div className="rounded-md border border-red-200 bg-red-50 p-2 text-xs text-kite-sell">
                  {error}
                </div>
              )}
              <Button type="submit" loading={loading} fullWidth size="lg">
                Verify
              </Button>
            </form>
          </>
        )}

        {stage === 'done' && (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto mb-3 text-kite-green" size={48} />
            <h2 className="mb-2 text-lg font-semibold">Account created</h2>
            <p className="mb-6 text-sm text-kite-muted">
              Your signup is now pending admin approval. We will notify you on Telegram (if linked)
              as soon as you are approved — usually within a few hours.
            </p>
            <Button onClick={() => router.replace('/login')} fullWidth>
              Back to login
            </Button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
