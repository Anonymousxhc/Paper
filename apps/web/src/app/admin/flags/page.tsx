'use client';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ALL_FEATURE_FLAGS, FEATURE_FLAG_LABELS } from '@akatsukix/shared';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

export default function AdminFlags() {
  const [userIds, setUserIds] = useState('');
  const [flag, setFlag] = useState<string>(ALL_FEATURE_FLAGS[0]);
  const [enabled, setEnabled] = useState(true);
  const [status, setStatus] = useState<string | null>(null);

  const apply = useMutation({
    mutationFn: async () =>
      (
        await api.post('/admin/flags/override', {
          userIds: userIds
            .split(/[,\s]+/u)
            .map((s) => s.trim())
            .filter(Boolean),
          flag,
          enabled,
        })
      ).data as { ok: boolean; count: number },
    onSuccess: (d) => setStatus(`Applied to ${d.count} user(s).`),
    onError: (e) => setStatus((e as Error).message),
  });

  return (
    <div className="p-6">
      <h1 className="mb-6 text-xl font-bold">Feature-flag overrides</h1>
      <Card className="max-w-2xl p-5">
        <p className="mb-4 text-sm text-kite-muted">
          Grant or revoke a feature flag for one or more users, regardless of their plan.
          Overrides always win over plan defaults.
        </p>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium">User IDs</label>
            <textarea
              rows={3}
              placeholder="Paste one or more user IDs, comma or newline separated"
              value={userIds}
              onChange={(e) => setUserIds(e.target.value)}
              className="w-full rounded-md border border-kite-border bg-white px-3 py-2 text-sm outline-none focus:border-kite-blue focus:ring-2 focus:ring-kite-blue-soft"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Flag</label>
            <select
              value={flag}
              onChange={(e) => setFlag(e.target.value)}
              className="h-11 w-full rounded-md border border-kite-border bg-white px-3 text-sm"
            >
              {ALL_FEATURE_FLAGS.map((f) => (
                <option key={f} value={f}>
                  {f} — {FEATURE_FLAG_LABELS[f]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={enabled}
                onChange={() => setEnabled(true)}
              />
              Enable
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={!enabled}
                onChange={() => setEnabled(false)}
              />
              Disable
            </label>
          </div>
          <Button onClick={() => apply.mutate()} loading={apply.isPending}>
            Apply override
          </Button>
          {status && <div className="text-sm text-kite-green">{status}</div>}
        </div>
      </Card>
    </div>
  );
}
