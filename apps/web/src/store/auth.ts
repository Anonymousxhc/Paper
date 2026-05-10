'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  plan: 'FREE' | 'PRO' | 'PREMIUM';
  planExpiresAt: string | null;
  trialEndsAt: string | null;
  telegramUserId: string | null;
  telegramVerified: boolean;
}

interface AuthState {
  token: string | null;
  user: SessionUser | null;
  setSession: (t: string, u: SessionUser) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: (token, user) => {
        if (typeof window !== 'undefined') window.localStorage.setItem('akatsukix.token', token);
        set({ token, user });
      },
      logout: () => {
        if (typeof window !== 'undefined') window.localStorage.removeItem('akatsukix.token');
        set({ token: null, user: null });
      },
    }),
    { name: 'akatsukix.auth' },
  ),
);
