import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

export function AppHeader({ label }: { label: string }) {
  const theme = useTheme();
  const router = useRouter();
  const { session, loading, signOut } = useAuth();
  const [error, setError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    setError('');
    try {
      await signOut();
      router.replace('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign out.');
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <View>
      <View style={[styles.topbar, { borderBottomColor: theme.line }]}>
        <Link href="/" asChild>
          <Pressable style={styles.brandLockup} accessibilityLabel="Trigly calculator">
            <View style={[styles.brandMark, { borderColor: theme.teal }]}>
              <Text style={[styles.brandTriangle, { color: theme.teal }]}>△</Text>
            </View>
            <Text style={[styles.brandName, { color: theme.text }]}>
              Trigly<Text style={{ color: theme.teal }}>.</Text>
            </Text>
          </Pressable>
        </Link>
        <View style={styles.actions}>
          <Text style={[styles.statusText, { color: theme.textSecondary }]}>{label}</Text>
          {!loading && (
            session ? (
              <>
                <Link href="/history" asChild>
                  <Pressable hitSlop={6}>
                    <Text style={[styles.actionText, { color: theme.teal }]}>History</Text>
                  </Pressable>
                </Link>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handleSignOut()}
                  disabled={signingOut}
                  hitSlop={6}>
                  <Text style={[styles.actionText, { color: theme.textSecondary }]}>
                    {signingOut ? '…' : 'Sign out'}
                  </Text>
                </Pressable>
              </>
            ) : (
              <Link href="/login" asChild>
                <Pressable hitSlop={6}>
                  <Text style={[styles.actionText, { color: theme.teal }]}>Sign in</Text>
                </Pressable>
              </Link>
            )
          )}
        </View>
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  topbar: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: {
    width: 29,
    height: 29,
    borderWidth: 1.5,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTriangle: { fontSize: 20, lineHeight: 23, fontWeight: '700' },
  brandName: { fontSize: 19, fontWeight: '700', letterSpacing: -0.5 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  statusText: { fontSize: 8, fontWeight: '700', letterSpacing: 0.8 },
  actionText: { fontSize: 10, fontWeight: '700' },
  errorText: { marginTop: 6, color: '#a14338', fontSize: 11, textAlign: 'right' },
});
