'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Card } from '@/components/Card';
import { cn } from '@/lib/cn';
import { formatInr } from '@/lib/format';
import Link from 'next/link';

const statuses = ['', 'PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED', 'BANNED'];

export default function AdminUsers() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const { data: users = [] } = useQuery({
    queryKey: ['admin-users', q, status],
    queryFn: async () =>
      (
        await api.get('/admin/users', {
          params: {
            q: q || undefined,
            status: status || undefined,
          },
        })
      ).data as Array<{
        id: string;
        name: string;
        email: string;
        status: string;
        role: string;
        telegramUserId: string | null;
        telegramVerified: boolean;
        plan: { code: string };
        createdAt: string;
      }>,
    refetchInterval: 10000,
  });

  const approve = useMutation({
    mutationFn: async (id: string) => (await api.post(`/admin/users/${id}/approve`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const reject = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) =>
      (await api.post(`/admin/users/${id}/reject`, { reason })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  return (
    <div className="p-6">
      <h1 className="mb-6 text-xl font-bold">Users</h1>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="w-72">
          <Input
            placeholder="Search name, email, Telegram ID"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-11 rounded-md border border-kite-border bg-white px-3 text-sm"
        >
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s || 'All statuses'}
            </option>
          ))}
        </select>
      </div>

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-kite-bg text-xs uppercase text-kite-muted">
            <tr>
              <th className="px-4 py-2 text-left">User</th>
              <th className="px-4 py-2 text-left">Plan</th>
              <th className="px-4 py-2 text-left">Status</th>
              <th className="px-4 py-2 text-left">Telegram</th>
              <th className="px-4 py-2 text-left">Created</th>
              <th className="px-4 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-kite-border">
                <td className="px-4 py-2">
                  <Link href={`/admin/users/${u.id}`} className="font-medium hover:text-kite-blue">
                    {u.name}
                  </Link>
                  <div className="text-xs text-kite-muted">{u.email}</div>
                </td>
                <td className="px-4 py-2">{u.plan.code}</td>
                <td className="px-4 py-2">
                  <span
                    className={cn(
                      'rounded px-2 py-0.5 text-[11px] font-semibold',
                      u.status === 'ACTIVE' && 'bg-green-50 text-kite-green',
                      u.status === 'PENDING' && 'bg-amber-50 text-amber-700',
                      u.status === 'REJECTED' && 'bg-red-50 text-kite-sell',
                      u.status === 'SUSPENDED' && 'bg-gray-100 text-gray-700',
                      u.status === 'BANNED' && 'bg-red-100 text-red-700',
                    )}
                  >
                    {u.status}
                  </span>
                </td>
                <td className="px-4 py-2 text-xs">
                  {u.telegramUserId ? (
                    <span className={u.telegramVerified ? 'text-kite-green' : 'text-kite-muted'}>
                      {u.telegramUserId} {u.telegramVerified && '✓'}
                    </span>
                  ) : (
                    <span className="text-kite-muted">—</span>
                  )}
                </td>
                <td className="px-4 py-2 text-xs text-kite-muted">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-2">
                  <div className="flex justify-end gap-2">
                    {u.status === 'PENDING' && (
                      <>
                        <Button size="sm" onClick={() => approve.mutate(u.id)}>
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => reject.mutate({ id: u.id })}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    <Link href={`/admin/users/${u.id}`}>
                      <Button size="sm" variant="outline">
                        Details
                      </Button>
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-sm text-kite-muted">
                  No users match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
