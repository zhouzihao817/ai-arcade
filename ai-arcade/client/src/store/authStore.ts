// ============================================================
//  AuthStore — 认证状态管理
//  ============================================================

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile } from '../../../shared/types';

interface AuthState {
  token: string | null;
  user: UserProfile | null;
  isAuthenticated: boolean;

  setAuth: (token: string, user: UserProfile) => void;
  updateCoins: (coins: number) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,

      setAuth: (token, user) =>
        set({ token, user, isAuthenticated: true }),

      updateCoins: (coins) =>
        set((state) => ({
          user: state.user ? { ...state.user, coins } : null,
        })),

      logout: () =>
        set({ token: null, user: null, isAuthenticated: false }),
    }),
    {
      name: 'ai-arcade-auth',
    },
  ),
);