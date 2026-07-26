import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '@/lib/api';

interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string | null;
  role: string;
  phone?: string;
  bio?: string;
  preferences?: any;
  isVerified?: boolean;
  _count?: {
    bookings: number;
    itineraries: number;
    reviews: number;
    savedPlaces: number;
  };
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  setTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  fetchUser: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isLoading: false,
      isAuthenticated: false,

      login: async (email: string, password: string) => {
        set({ isLoading: true });
        try {
          const res = await api.post<any>('/auth/login', { email, password });
          const { user, accessToken, refreshToken } = res.data;
          
          localStorage.setItem('voyageai_token', accessToken);
          set({
            user,
            accessToken,
            refreshToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      register: async (name: string, email: string, password: string) => {
        set({ isLoading: true });
        try {
          const res = await api.post<any>('/auth/register', { name, email, password });
          const { user, accessToken, refreshToken } = res.data;
          
          localStorage.setItem('voyageai_token', accessToken);
          set({
            user,
            accessToken,
            refreshToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        localStorage.removeItem('voyageai_token');
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        });
      },

      setTokens: async (accessToken: string, refreshToken: string) => {
        localStorage.setItem('voyageai_token', accessToken);
        set({ accessToken, refreshToken, isAuthenticated: true });
        await get().fetchUser();
      },

      fetchUser: async () => {
        try {
          const res = await api.get<any>('/auth/me');
          set({ user: res.data, isAuthenticated: true });
        } catch {
          get().logout();
        }
      },

      updateUser: (data: Partial<User>) => {
        set((state) => ({
          user: state.user ? { ...state.user, ...data } : null,
        }));
      },
    }),
    {
      name: 'voyageai-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
