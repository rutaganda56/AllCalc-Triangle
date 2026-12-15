import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

type AuthMode = 'sign-in' | 'sign-up';

export default function LoginScreen() {
  const theme = useTheme();
  const {
    session,
    loading,
    error: sessionError,
    isConfigured,
    signInWithPassword,
    signUp,
    signInWithGoogle,
  } = useAuth();
  const [mode, setMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (!loading && session) router.replace('/history');
  }, [loading, session]);

  async function submit() {
    setError('');
    setMessage('');
    setWorking(true);
    try {
      if (mode === 'sign-up') {
        const hasSession = await signUp(email.trim(), password);
        if (hasSession) {
          router.replace('/history');
        } else {
          setMessage('Check your email for a confirmation link before signing in.');
        }
      } else {
        await signInWithPassword(email.trim(), password);
        router.replace('/history');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Authentication failed.');
    } finally {
      setWorking(false);
    }
  }

  async function continueWithGoogle() {
    setError('');
    setWorking(true);
    try {
      await signInWithGoogle();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Google sign-in could not be started.');
    } finally {
      setWorking(false);
    }
  }

  const displayedError = error || sessionError;

  return (
    <SafeAreaView
      style={StyleSheet.flatten([styles.safeArea, { backgroundColor: theme.background }])}
      edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <AppHeader label="YOUR WORKSPACE" />
            <View style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
              <Text style={[styles.kicker, { color: theme.teal }]}>YOUR GEOMETRY WORKSPACE</Text>
              <Text style={[styles.title, { color: theme.text }]}>
                {mode === 'sign-in' ? 'Welcome back.' : 'Create your account.'}
              </Text>
              <Text style={[styles.description, { color: theme.textSecondary }]}>
                Sign in to save calculations and return to them later.
              </Text>

              {!isConfigured ? (
                <Text accessibilityRole="alert" style={styles.notice}>
                  Supabase isn’t connected yet. Set EXPO_PUBLIC_SUPABASE_URL and
                  EXPO_PUBLIC_SUPABASE_ANON_KEY to enable accounts.
                </Text>
              ) : null}

              <Pressable
                accessibilityRole="button"
                onPress={() => void continueWithGoogle()}
                disabled={working || loading || !isConfigured}
                style={({ pressed }) => [
                  styles.googleButton,
                  { borderColor: theme.line },
                  pressed && styles.pressed,
                  (working || loading || !isConfigured) && styles.disabled,
                ]}>
                <Text style={[styles.googleMark, { color: theme.text }]}>G</Text>
                <Text style={[styles.googleText, { color: theme.text }]}>Continue with Google</Text>
              </Pressable>

              <View style={styles.divider}>
                <View style={[styles.dividerLine, { backgroundColor: theme.line }]} />
                <Text style={[styles.dividerText, { color: theme.textSecondary }]}>or with email</Text>
                <View style={[styles.dividerLine, { backgroundColor: theme.line }]} />
              </View>

              <View style={styles.form}>
                <Text style={[styles.label, { color: theme.text }]}>Email</Text>
                <TextInput
                  accessibilityLabel="Email"
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                  editable={!working}
                  style={[styles.input, { backgroundColor: theme.background, borderColor: theme.line, color: theme.text }]}
                />
                <Text style={[styles.label, { color: theme.text }]}>Password</Text>
                <TextInput
                  accessibilityLabel="Password"
                  autoCapitalize="none"
                  autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  editable={!working}
                  style={[styles.input, { backgroundColor: theme.background, borderColor: theme.line, color: theme.text }]}
                />
              </View>

              {displayedError ? (
                <Text accessibilityRole="alert" style={styles.errorText}>{displayedError}</Text>
              ) : null}
              {message ? (
                <Text accessibilityRole="alert" style={styles.successText}>{message}</Text>
              ) : null}

              <Pressable
                accessibilityRole="button"
                onPress={() => void submit()}
                disabled={working || loading || !isConfigured}
                style={({ pressed }) => [
                  styles.submitButton,
                  { backgroundColor: theme.tealDark },
                  pressed && styles.pressed,
                  (working || loading || !isConfigured) && styles.disabled,
                ]}>
                {working ? <ActivityIndicator color="#ffffff" /> : null}
                <Text style={styles.submitText}>
                  {working ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}
                </Text>
              </Pressable>

              <View style={styles.switchRow}>
                <Text style={[styles.switchText, { color: theme.textSecondary }]}>
                  {mode === 'sign-in' ? 'New here?' : 'Already have an account?'}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in');
                    setError('');
                    setMessage('');
                  }}>
                  <Text style={[styles.switchAction, { color: theme.teal }]}>
                    {mode === 'sign-in' ? 'Create an account' : 'Sign in'}
                  </Text>
                </Pressable>
              </View>
              <Link href="/" asChild>
                <Pressable style={styles.backLink}>
                  <Text style={[styles.backText, { color: theme.textSecondary }]}>Back to calculator</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 28 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 },
  card: { borderWidth: 1, borderRadius: 14, padding: 20, marginTop: 22 },
  kicker: { fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  title: { marginTop: 9, fontSize: 26, fontWeight: '600', letterSpacing: -0.8 },
  description: { marginTop: 8, fontSize: 13, lineHeight: 19 },
  notice: { marginTop: 15, padding: 11, borderRadius: 8, color: '#805f2d', backgroundColor: '#f8f1df', fontSize: 12, lineHeight: 18 },
  googleButton: {
    minHeight: 47,
    marginTop: 20,
    borderWidth: 1,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleMark: { fontSize: 16, fontWeight: '700' },
  googleText: { fontSize: 13, fontWeight: '600' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 19 },
  dividerLine: { height: StyleSheet.hairlineWidth, flex: 1 },
  dividerText: { fontSize: 10 },
  form: { gap: 8 },
  label: { marginTop: 5, fontSize: 11, fontWeight: '600' },
  input: { height: 46, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontSize: 14 },
  errorText: { marginTop: 10, color: '#a14338', fontSize: 12, lineHeight: 18 },
  successText: { marginTop: 10, color: '#187a6f', fontSize: 12, lineHeight: 18 },
  submitButton: {
    minHeight: 47,
    borderRadius: 8,
    marginTop: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  switchRow: { marginTop: 17, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 5 },
  switchText: { fontSize: 11 },
  switchAction: { fontSize: 11, fontWeight: '700' },
  backLink: { alignSelf: 'center', marginTop: 20 },
  backText: { fontSize: 11, fontWeight: '600' },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.55 },
});
