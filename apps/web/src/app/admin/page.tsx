'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Users, AlertCircle, ShieldCheck, Ban, Activity } from 'lucide-react';

export default function AdminDashboard() {
  const { data } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => (await api.get('/admin/stats')).data as {
      total: number;
      pending: number;
      active: number;
      suspended: number;
      banned: number;
      ordersToday: number;
    },
    refetchInterval: 10000,
  });

  const cards = [
    { label: 'Total users', value: data?.total ?? 0, icon: Users, color: 'text-kite-blue bg-kite-blue-soft' },
    { label: 'Pending approval', value: data?.pending ?? 0, icon: AlertCircle, color: 'text-amber-600 bg-amber-100' },
    { label: 'Active', value: data?.active ?? 0, icon: ShieldCheck, color: 'text-kite-green bg-green-50' },
    { label: 'Suspended / banned', value: (data?.suspended ?? 0) + (data?.banned ?? 0), icon: Ban, color: 'text-kite-sell bg-red-50' },
    { label: 'Orders today', value: data?.ordersToday ?? 0, icon: Activity, color: 'text-purple-600 bg-purple-50' },
  ];

  return (
    <div className="p-6">
      <h1 className="mb-6 text-xl font-bold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-kite-border bg-white p-4 shadow-card">
            <div className={`mb-3 inline-flex rounded-md p-2 ${c.color}`}>
              <c.icon size={18} />
            </div>
            <div className="text-2xl font-bold">{c.value}</div>
            <div className="text-xs text-kite-muted">{c.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
