'use client';
import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

export default function AdminFyers() {
  const [authCode, setAuthCode] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const { data: url } = useQuery({
    queryKey: ['fyers-url'],
    queryFn: async () => (await api.get('/admin/fyers/auth-url')).data as { url: string },
  });

  const exchange = useMutation({
    mutationFn: async () =>
      (await api.post('/admin/fyers/token', { authCode })).data,
    onSuccess: () => setMsg('Access token saved.'),
    onError: (e) => setMsg((e as Error).message),
  });

  return (
    <div className="p-6">
      <h1 className="mb-6 text-xl font-bold">Fyers integration</h1>
      <Card className="max-w-2xl p-5">
        <ol className="mb-5 list-decimal space-y-1 pl-5 text-sm">
          <li>
            Open Fyers login URL:{' '}
            {url?.url ? (
              <a
                href={url.url}
                target="_blank"
                rel="noreferrer"
                className="break-all text-kite-blue underline"
              >
                {url.url}
              </a>
            ) : (
              '(loading…)'
            )}
          </li>
          <li>Log in and copy the <code>auth_code</code> from the redirect URL.</li>
          <li>Paste it below and save. The tick-worker will pick up the new token automatically.</li>
        </ol>
        <div className="space-y-3">
          <Input
            label="Auth code"
            value={authCode}
            onChange={(e) => setAuthCode(e.target.value)}
          />
          <Button onClick={() => exchange.mutate()} loading={exchange.isPending}>
            Exchange &amp; save token
          </Button>
          {msg && <div className="text-sm text-kite-green">{msg}</div>}
        </div>
      </Card>
    </div>
  );
}
