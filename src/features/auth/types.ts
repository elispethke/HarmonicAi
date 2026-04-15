export interface LoginFormValues {
  email: string;
  password: string;
}

export interface LoginFormErrors {
  email?: string;
  password?: string;
}

export type SocialProvider = 'google' | 'apple';

// --- Supabase integration shape (future) ---
// When connecting Supabase Auth, replace the handler bodies:
//
// signInWithEmail:
//   const { error } = await supabase.auth.signInWithPassword({ email, password })
//
// signInWithGoogle:
//   const { error } = await supabase.auth.signInWithOAuth({
//     provider: 'google',
//     options: { redirectTo: makeRedirectUri() },
//   })
//
// signInWithApple:
//   const { error } = await supabase.auth.signInWithOAuth({ provider: 'apple' })
//
// Access the session via: supabase.auth.getSession()
// Listen for auth state: supabase.auth.onAuthStateChange(...)

export interface AuthHandlers {
  onEmailLogin: (values: LoginFormValues) => Promise<void>;
  onSocialLogin: (provider: SocialProvider) => Promise<void>;
  onForgotPassword: (email: string) => void;
  onNavigateSignUp: () => void;
}
