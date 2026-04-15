import { create } from 'zustand';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

interface AuthStore {
  user: AuthUser | null;
  isGuest: boolean;
  isAuthenticated: boolean;

  // ── Actions ──────────────────────────────────────────────────────────────
  setUser: (user: AuthUser) => void;
  updateUser: (partial: Partial<Pick<AuthUser, 'name' | 'email'>>) => void;
  setGuest: () => void;
  signOut: () => void;
}

// 🔌 Supabase integration:
//   Replace mock implementations with:
//   - signIn: supabase.auth.signInWithPassword({ email, password })
//   - signUp: supabase.auth.signUp({ email, password, options: { data: { name } } })
//   - signOut: supabase.auth.signOut()
//   - onAuthStateChange: supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user))

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isGuest: false,
  isAuthenticated: false,

  setUser: (user) => set({ user, isGuest: false, isAuthenticated: true }),

  updateUser: (partial) =>
    set((s) => ({
      user: s.user ? { ...s.user, ...partial } : s.user,
    })),

  setGuest: () =>
    set({
      user: {
        id: 'guest',
        name: 'Guest',
        email: '',
      },
      isGuest: true,
      isAuthenticated: true,
    }),

  signOut: () => set({ user: null, isGuest: false, isAuthenticated: false }),
}));
