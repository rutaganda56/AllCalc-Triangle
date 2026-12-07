import type { Session } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';

type AuthContextValue = {
  session: Session | null;
  loading: boolean;
  error: string;
  isConfigured: boolean;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<boolean>;
  signInWithGoogle: () => Promise<void>;
  completeAuthCallback: (code: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function getAuthRedirectUrl() {
  if (Platform.OS === 'web') {
    return `${window.location.origin}/auth/callback`;
  }
  return Constants.expoGoConfig
    ? Linking.createURL('auth/callback')
    : Linking.createURL('auth/callback', { scheme: 'triglymobile' });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
      setError('');
    });

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      setLoading(false);
    }).catch((cause: unknown) => {
      if (!active) return;
      setError(cause instanceof Error ? cause.message : 'Could not load the sign-in session.');
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const requireClient = useCallback(() => {
    if (!supabase) {
      throw new Error('Authentication is not configured. Add the Supabase environment variables.');
    }
    return supabase;
  }, []);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const client = requireClient();
    const { error: authError } = await client.auth.signInWithPassword({ email, password });
    if (authError) throw authError;
  }, [requireClient]);

  const signUp = useCallback(async (email: string, password: string) => {
    const client = requireClient();
    const { data, error: authError } = await client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: getAuthRedirectUrl() },
    });
    if (authError) throw authError;
    return Boolean(data.session);
  }, [requireClient]);

  const completeAuthCallback = useCallback(async (code: string) => {
    const client = requireClient();
    const { error: authError } = await client.auth.exchangeCodeForSession(code);
    if (authError) throw authError;
  }, [requireClient]);

  const signInWithGoogle = useCallback(async () => {
    const client = requireClient();
    const redirectTo = getAuthRedirectUrl();
    const { data, error: authError } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: Platform.OS !== 'web',
      },
    });
    if (authError) throw authError;
    if (!data.url) throw new Error('Google sign-in did not return an authorization URL.');

    if (Platform.OS === 'web') {
      window.location.assign(data.url);
      return;
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== 'success') return;

    const { queryParams } = Linking.parse(result.url);
    const callbackError = queryParams?.error_description ?? queryParams?.error;
    if (typeof callbackError === 'string') throw new Error(callbackError);
    const code = queryParams?.code;
    if (typeof code !== 'string') {
      throw new Error('The sign-in response did not include an authorization code.');
    }
    await completeAuthCallback(code);
  }, [completeAuthCallback, requireClient]);

  const signOut = useCallback(async () => {
    const client = requireClient();
    const { error: authError } = await client.auth.signOut();
    if (authError) throw authError;
  }, [requireClient]);

  const value = useMemo(
    () => ({
      session,
      loading,
      error,
      isConfigured: isSupabaseConfigured,
      signInWithPassword,
      signUp,
      signInWithGoogle,
      completeAuthCallback,
      signOut,
    }),
    [
      session,
      loading,
      error,
      signInWithPassword,
      signUp,
      signInWithGoogle,
      completeAuthCallback,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider.');
  return context;
}
