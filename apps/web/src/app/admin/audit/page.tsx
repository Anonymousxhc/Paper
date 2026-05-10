'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card } from '@/components/Card';

export default function AdminAudit() {
  const { data = [] } = useQuery({
    queryKey: ['admin-audit'],
    queryFn: async () => (await api.get('/admin/audit')).data as Array<{
      id: string;
      action: string;
      targetType: string | null;
      targetId: string | null;
      createdAt: string;
      actor?: { email: string; name: string } | null;
      metadata: Record<string, unknown> | null;
    }>,
    refetchInterval: 10000,
  });

  return (
    <div className="p-6">
      <h1 className="mb-6 text-xl font-bold">Audit log</h1>
      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-kite-bg text-xs uppercase text-kite-muted">
            <tr>
              <th className="px-4 py-2 text-left">Time</th>
              <th className="px-4 py-2 text-left">Actor</th>
              <th className="px-4 py-2 text-left">Action</th>
              <th className="px-4 py-2 text-left">Target</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.id} className="border-t border-kite-border">
                <td className="px-4 py-2 text-xs text-kite-muted">
                  {new Date(row.createdAt).toLocaleString()}
                </td>
                <td className="px-4 py-2 text-xs">
                  {row.actor?.email ?? 'system'}
                </td>
                <td className="px-4 py-2">
                  <span className="rounded bg-kite-blue-soft px-2 py-0.5 text-xs font-semibold text-kite-blue">
                    {row.action}
                  </span>
                </td>
                <td className="px-4 py-2 text-xs text-kite-muted">
                  {row.targetType}:{row.targetId}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
