'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/store/auth';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { token, user } = useAuth();

  useEffect(() => {
    if (!token || !user) router.replace('/login');
  }, [token, user, router]);

  if (!token || !user) return null;
  return <>{children}</>;
}
