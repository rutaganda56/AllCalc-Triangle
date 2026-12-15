import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

export default function AuthCallbackScreen() {
  const theme = useTheme();
  const { completeAuthCallback, isConfigured } = useAuth();
  const { code, error: providerError, error_description: errorDescription } =
    useLocalSearchParams<{ code?: string; error?: string; error_description?: string }>();
  const [callbackError, setCallbackError] = useState('');

  useEffect(() => {
    let active = true;
    if (!isConfigured || providerError || errorDescription || !code) return;

    void completeAuthCallback(code).then(() => {
      if (active) router.replace('/history');
    }).catch((cause: unknown) => {
      if (!active) return;
      setCallbackError(cause instanceof Error ? cause.message : 'Could not complete sign-in.');
    });

    return () => {
      active = false;
    };
  }, [code, completeAuthCallback, errorDescription, isConfigured, providerError]);

  const error = callbackError ||
    (!isConfigured
      ? 'Authentication is not configured.'
      : errorDescription || providerError || (!code
          ? 'The sign-in link is missing its authorization code. Please try signing in again.'
          : ''));

  return (
    <SafeAreaView style={StyleSheet.flatten([styles.safeArea, { backgroundColor: theme.background }])}>
      <View style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
        <Text style={[styles.kicker, { color: theme.teal }]}>SECURE SIGN-IN</Text>
        <Text style={[styles.title, { color: theme.text }]}>{error ? 'Sign-in didn’t finish.' : 'One moment.'}</Text>
        {!error ? (
          <View style={styles.messageRow}>
            <ActivityIndicator color={theme.teal} />
            <Text style={[styles.message, { color: theme.textSecondary }]}>Completing sign-in…</Text>
          </View>
        ) : null}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {error ? (
          <Link href="/login" asChild>
            <Pressable style={StyleSheet.flatten([styles.button, { backgroundColor: theme.tealDark }])}>
              <Text style={styles.buttonText}>Return to sign in</Text>
            </Pressable>
          </Link>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 500, alignSelf: 'center', borderWidth: 1, borderRadius: 14, padding: 22 },
  kicker: { fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  title: { marginTop: 9, fontSize: 24, fontWeight: '600' },
  messageRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 13 },
  message: { fontSize: 13 },
  error: { marginTop: 13, color: '#a14338', fontSize: 12, lineHeight: 18 },
  button: { minHeight: 45, borderRadius: 8, marginTop: 18, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontSize: 13, fontWeight: '700' },
});
