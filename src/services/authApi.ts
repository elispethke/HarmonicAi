import { AuthUser } from '@/store/useAuthStore';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SignInParams {
  email: string;
  password: string;
}

export interface SignUpParams {
  name: string;
  email: string;
  password: string;
}

export interface AuthResult {
  user: AuthUser;
  token: string;
}

// ─── Mock auth service ────────────────────────────────────────────────────────
// 🔌 Supabase integration points are marked below.

/**
 * Sign in with email and password.
 * 🔌 Replace with: supabase.auth.signInWithPassword({ email, password })
 */
export async function signInWithEmail(params: SignInParams): Promise<AuthResult> {
  await new Promise((r) => setTimeout(r, 1000)); // simulate latency

  // Mock: always succeeds
  return {
    user: {
      id: `user_${Date.now()}`,
      name: params.email.split('@')[0],
      email: params.email,
    },
    token: `mock_token_${Date.now()}`,
  };
}

/**
 * Create a new account.
 * 🔌 Replace with: supabase.auth.signUp({ email, password, options: { data: { name } } })
 */
export async function signUpWithEmail(params: SignUpParams): Promise<AuthResult> {
  await new Promise((r) => setTimeout(r, 1200));

  return {
    user: {
      id: `user_${Date.now()}`,
      name: params.name,
      email: params.email,
    },
    token: `mock_token_${Date.now()}`,
  };
}

/**
 * Sign in with Google.
 * 🔌 Replace with: supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: makeRedirectUri() } })
 */
export async function signInWithGoogle(): Promise<AuthResult> {
  await new Promise((r) => setTimeout(r, 800));
  return {
    user: { id: 'google_user', name: 'Google User', email: 'user@gmail.com' },
    token: `google_token_${Date.now()}`,
  };
}

/**
 * Sign in with Apple.
 * 🔌 Replace with: supabase.auth.signInWithOAuth({ provider: 'apple' })
 */
export async function signInWithApple(): Promise<AuthResult> {
  await new Promise((r) => setTimeout(r, 800));
  return {
    user: { id: 'apple_user', name: 'Apple User', email: 'user@icloud.com' },
    token: `apple_token_${Date.now()}`,
  };
}

/**
 * Send password reset email.
 * 🔌 Replace with: supabase.auth.resetPasswordForEmail(email)
 */
export async function resetPassword(email: string): Promise<void> {
  await new Promise((r) => setTimeout(r, 600));
  console.log(`[Mock] Password reset email sent to ${email}`);
}

/**
 * Sign out.
 * 🔌 Replace with: supabase.auth.signOut()
 */
export async function signOut(): Promise<void> {
  await new Promise((r) => setTimeout(r, 300));
}
