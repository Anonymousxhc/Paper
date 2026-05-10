'use client';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Card } from '@/components/Card';
import { formatInr } from '@/lib/format';

export default function AdminUserDetail() {
  const params = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { data: user } = useQuery({
    queryKey: ['admin-user', params.id],
    queryFn: async () => (await api.get(`/admin/users/${params.id}`)).data,
    enabled: !!params.id,
  });

  const [planCode, setPlanCode] = useState<string>('');
  const [virtualCash, setVirtualCash] = useState<string>('');
  const [note, setNote] = useState<string>('');

  const update = useMutation({
    mutationFn: async () =>
      (
        await api.post(`/admin/users/${params.id}`, {
          ...(planCode ? { planCode } : {}),
          ...(virtualCash ? { virtualCash: Number(virtualCash) } : {}),
          ...(note ? { note } : {}),
        })
      ).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-user', params.id] }),
  });

  const reset = useMutation({
    mutationFn: async () =>
      (await api.post(`/admin/users/${params.id}/reset-portfolio`)).data,
  });

  const pwd = useMutation({
    mutationFn: async () =>
      (await api.post(`/admin/users/${params.id}/reset-password`)).data as {
        tempPassword: string;
        delivered: boolean;
      },
  });

  if (!user) return <div className="p-6">Loading…</div>;

  return (
    <div className="p-6">
      <h1 className="mb-2 text-xl font-bold">{user.name}</h1>
      <div className="mb-6 text-sm text-kite-muted">{user.email}</div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-4">
          <h3 className="mb-3 font-semibold">Status</h3>
          <div className="space-y-2 text-sm">
            <div>
              Status: <b>{user.status}</b>
            </div>
            <div>
              Role: <b>{user.role}</b>
            </div>
            <div>
              Plan: <b>{user.plan.code}</b>
            </div>
            <div>
              Telegram: <b>{user.telegramUserId ?? '—'}</b>{' '}
              {user.telegramVerified ? '✓' : ''}
            </div>
            <div>
              Cash:{' '}
              <b>
                {user.portfolios?.[0]
                  ? formatInr(Number(user.portfolios[0].cashBalance))
                  : '—'}
              </b>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="mb-3 font-semibold">Modify</h3>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Assign plan</label>
              <select
                value={planCode}
                onChange={(e) => setPlanCode(e.target.value)}
                className="h-11 w-full rounded-md border border-kite-border bg-white px-3 text-sm"
              >
                <option value="">— No change —</option>
                <option value="FREE">FREE</option>
                <option value="PRO">PRO</option>
                <option value="PREMIUM">PREMIUM</option>
              </select>
            </div>
            <Input
              label="Virtual cash (₹)"
              type="number"
              min={0}
              value={virtualCash}
              onChange={(e) => setVirtualCash(e.target.value)}
            />
            <Input label="Admin note" value={note} onChange={(e) => setNote(e.target.value)} />
            <Button onClick={() => update.mutate()} loading={update.isPending} fullWidth>
              Save changes
            </Button>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="mb-2 font-semibold">Danger zone</h3>
          <div className="space-y-2">
            <Button
              variant="outline"
              fullWidth
              onClick={() => reset.mutate()}
              loading={reset.isPending}
            >
              Reset portfolio
            </Button>
            <Button
              variant="outline"
              fullWidth
              onClick={() => pwd.mutate()}
              loading={pwd.isPending}
            >
              Reset password
            </Button>
            {pwd.data && (
              <div className="rounded-md bg-kite-blue-soft p-3 text-xs">
                Temporary password: <code className="font-semibold">{pwd.data.tempPassword}</code>
                <div className="mt-1 text-kite-muted">
                  {pwd.data.delivered
                    ? 'Delivered to user via Telegram.'
                    : 'User has no verified Telegram — share this manually.'}
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="mb-2 font-semibold">Active feature-flag overrides</h3>
          {user.flagOverrides?.length ? (
            <ul className="space-y-1 text-xs">
              {user.flagOverrides.map((o: { id: string; flag: string; enabled: boolean }) => (
                <li key={o.id} className="rounded bg-kite-bg px-2 py-1">
                  <span className={o.enabled ? 'text-kite-green' : 'text-kite-sell'}>
                    {o.enabled ? 'ENABLED' : 'DISABLED'}
                  </span>{' '}
                  {o.flag}
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-xs text-kite-muted">No overrides.</div>
          )}
        </Card>
      </div>
    </div>
  );
}
