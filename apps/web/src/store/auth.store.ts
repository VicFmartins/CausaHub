import { create } from 'zustand';
import { AuthUser } from '@causahub/shared-types';
import { clearStoredTokens, storeTokens } from '@/lib/api';
import { useOrganizationStore } from '@/store/organization.store';

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (
    user: AuthUser,
    tokens: { accessToken: string; refreshToken: string },
  ) => void;
  logout: () => void;
  setUser: (user: AuthUser | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,

  login: (user, tokens) => {
    storeTokens(tokens.accessToken, tokens.refreshToken);
    set({ user, isAuthenticated: true });
  },

  logout: () => {
    clearStoredTokens();
    useOrganizationStore.getState().setActiveOrganizationId(null);
    set({ user: null, isAuthenticated: false });
  },

  setUser: (user) => set({ user, isAuthenticated: Boolean(user) }),
}));
