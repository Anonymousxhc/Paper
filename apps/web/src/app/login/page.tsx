'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

export default function LoginPage() {
  const router = useRouter();
  const setSession = useAuth((s) => s.setSession);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setSession(data.token, data.user);
      router.replace(data.user.role === 'USER' ? '/app' : '/admin');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-kite-bg px-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-sm rounded-2xl border border-kite-border bg-white p-6 shadow-card"
      >
        <Link href="/" className="mb-6 block text-center text-lg font-bold text-kite-blue">
          AkatsukiX
        </Link>
        <h2 className="mb-1 text-lg font-semibold">Welcome back</h2>
        <p className="mb-5 text-sm text-kite-muted">Log in to continue paper trading.</p>
        <form onSubmit={onSubmit} className="space-y-3">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 p-2 text-xs text-kite-sell">
              {error}
            </div>
          )}
          <Button type="submit" loading={loading} fullWidth size="lg">
            Log in
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-kite-muted">
          New here?{' '}
          <Link href="/signup" className="font-medium text-kite-blue">
            Create an account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
