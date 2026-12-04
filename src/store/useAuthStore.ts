import { create } from 'zustand';
import * as db from '@/db/database';
import { verifyCredentials, type UserRole } from '@/lib/auth';

const SESSION_KEY = 'auth_role';

interface AuthState {
  ready: boolean;
  role: UserRole | null;
  init: () => Promise<void>;
  login: (role: UserRole, passcode: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  ready: false,
  role: null,

  init: async () => {
    if (get().ready) return;
    try {
      const saved = await db.getSetting(SESSION_KEY);
      const role: UserRole | null = saved === 'USHER' || saved === 'MEDIA' ? saved : null;
      set({ role, ready: true });
    } catch {
      set({ role: null, ready: true });
    }
  },

  login: async (role, passcode) => {
    if (!verifyCredentials(role, passcode)) return false;
    await db.setSetting(SESSION_KEY, role).catch(console.error);
    set({ role });
    return true;
  },

  logout: async () => {
    await db.setSetting(SESSION_KEY, null).catch(console.error);
    set({ role: null });
  },
}));
