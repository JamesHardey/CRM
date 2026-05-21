import { create } from 'zustand';
import { User } from '../types/auth.types';
import { storage } from '../utils/storage';

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  hasStartedOnboarding: boolean;
  isPublishingOnboarding: boolean;
  logoutNotice: string | null;
  setAuth: (user: User, token: string) => Promise<void>;
  setUser: (user: User) => void;
  setHasStartedOnboarding: (value: boolean) => Promise<void>;
  setIsPublishingOnboarding: (value: boolean) => void;
  logout: () => Promise<void>;
  handleUnauthorized: (message?: string) => Promise<void>;
  clearLogoutNotice: () => void;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  hasStartedOnboarding: false,
  isPublishingOnboarding: false,
  logoutNotice: null,
  setAuth: async (user, token) => {
    await storage.setItem(TOKEN_KEY, token);
    await storage.setItem(USER_KEY, JSON.stringify(user));

    set({
      user,
      token,
      isAuthenticated: !!token && !!user,
      hasStartedOnboarding: false,
      isPublishingOnboarding: false,
      logoutNotice: null,
    });
  },
  setUser: (user) => {
    const currentUser = get().user;
    const token = get().token;
    const hasStartedOnboarding = get().hasStartedOnboarding;
    const isPublishingOnboarding = get().isPublishingOnboarding;

    if (currentUser && JSON.stringify(currentUser) === JSON.stringify(user)) {
      return;
    }

    if (token) {
      storage.setItem(TOKEN_KEY, token);
      storage.setItem(USER_KEY, JSON.stringify(user));
    }

    set({
      user,
      isAuthenticated: !!token && !!user,
      hasStartedOnboarding,
      isPublishingOnboarding,
    });
  },
  setHasStartedOnboarding: async (value) => {
    set({ hasStartedOnboarding: value });
  },
  setIsPublishingOnboarding: (value) => {
    set({ isPublishingOnboarding: value });
  },

  logout: async () => {
    await storage.removeItem(TOKEN_KEY);
    await storage.removeItem(USER_KEY);
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      hasStartedOnboarding: false,
      isPublishingOnboarding: false,
      logoutNotice: null,
    });
  },
  handleUnauthorized: async (
    message = "You were signed out because your session expired. Please sign in again to continue.",
  ) => {
    const { token, logoutNotice } = get();

    if (!token && logoutNotice === message) {
      return;
    }

    await storage.removeItem(TOKEN_KEY);
    await storage.removeItem(USER_KEY);
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      hasStartedOnboarding: false,
      isPublishingOnboarding: false,
      logoutNotice: message,
    });
  },
  clearLogoutNotice: () => {
    set({ logoutNotice: null });
  },
  initialize: async () => {
    const token = await storage.getItem(TOKEN_KEY);
    const userJson = await storage.getItem(USER_KEY);

    if (token) {
      let user = null;
      if (userJson) {
        try {
          user = JSON.parse(userJson);
        } catch (e) {
          console.error('Failed to parse user from storage', e);
        }
      }

      set({
        token,
        user,
        isAuthenticated: !!token && !!user,
        hasStartedOnboarding: false,
        isPublishingOnboarding: false,
      });
      return;
    }

    set({ hasStartedOnboarding: false, isPublishingOnboarding: false });
  },

}));
