import { Link } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { formatCalculationText, formatNumber, formatPoint } from '@/lib/format';
import type {
  ApiError,
  HistoryEntry,
  LineEquation,
  SideLineEquations,
} from '@/types/calculation';

const equationForms: { label: string; key: keyof LineEquation }[] = [
  { label: 'Vector', key: 'vector' },
  { label: 'Parametric', key: 'parametric' },
  { label: 'Symmetric', key: 'symmetric' },
  { label: 'Implicit', key: 'implicit' },
  { label: 'Explicit (slope-intercept)', key: 'slopeIntercept' },
  { label: 'Normal', key: 'normal' },
  { label: 'Polar', key: 'polar' },
  { label: 'Intercept', key: 'interceptForm' },
];

function getApiUrl() {
  return (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8081').replace(/\/$/, '');
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function DetailRow({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.detailRow, { borderBottomColor: theme.line }]}>
      <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>{label}</Text>
      <Text selectable style={[styles.detailValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

function EquationGroup({
  side,
  title,
  equations,
}: {
  side: string;
  title: string;
  equations: SideLineEquations;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.equationGroup, { borderColor: theme.line }]}>
      <Text style={[styles.sideTitle, { color: theme.teal }]}>{side}</Text>
      {([
        ['Side', equations.side],
        ['Median', equations.median],
        ['Altitude', equations.altitude],
        ['Perpendicular bisector', equations.perpendicularBisector],
      ] as const).map(([lineType, line]) => (
        <View key={lineType} style={styles.lineType}>
          <Text style={[styles.lineTypeTitle, { color: theme.text }]}>{lineType}</Text>
          {equationForms.map(({ label, key }) => (
            <DetailRow key={key} label={label} value={formatCalculationText(line[key])} />
          ))}
        </View>
      ))}
    </View>
  );
}

function SavedCalculationDetails({ entry }: { entry: HistoryEntry }) {
  const theme = useTheme();
  const { calculation } = entry;
  return (
    <View style={styles.expandedContent}>
      <View style={styles.detailsSection}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Sides & angles</Text>
        {(['a', 'b', 'c'] as const).map((side) => (
          <DetailRow
            key={side}
            label={`Side ${side} · angle ${side.toUpperCase()}`}
            value={`${formatNumber(calculation.sides[side])} units · ${formatNumber(calculation.angles[side])}°`}
          />
        ))}
      </View>

      <View style={styles.detailsSection}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Triangle centers</Text>
        <DetailRow label="Centroid · G" value={formatPoint(calculation.centers.centroid)} />
        <DetailRow label="Incenter · I" value={formatPoint(calculation.centers.incenter)} />
        <DetailRow label="Orthocenter · H" value={formatPoint(calculation.centers.orthocenter)} />
        <DetailRow label="Circumcenter · O" value={formatPoint(calculation.centers.circumcenter)} />
      </View>

      <View style={styles.detailsSection}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Circle equations</Text>
        <DetailRow label="Incircle" value={formatCalculationText(calculation.incircle.equation)} />
        <DetailRow label="Circumcircle" value={formatCalculationText(calculation.circumcircle.equation)} />
        <DetailRow
          label="Incircle radius · area"
          value={`${formatNumber(calculation.incircle.radius)} units · ${formatNumber(calculation.incircle.area)} sq units`}
        />
        <DetailRow
          label="Circumcircle radius · area"
          value={`${formatNumber(calculation.circumcircle.radius)} units · ${formatNumber(calculation.circumcircle.area)} sq units`}
        />
      </View>

      <View style={styles.detailsSection}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Side, median, altitude & bisector equations</Text>
        {Object.entries(calculation.lines.bySide).map(([side, equations]) => (
          <EquationGroup key={side} side={side} title={side} equations={equations} />
        ))}
      </View>

      <View style={styles.detailsSection}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Calculation steps</Text>
        {calculation.steps.map((step, index) => (
          <View key={`${step.name}-${index}`} style={[styles.stepRow, { borderBottomColor: theme.line }]}>
            <Text style={[styles.stepNumber, { color: theme.teal }]}>
              {String(index + 1).padStart(2, '0')}
            </Text>
            <View style={styles.stepBody}>
              <Text style={[styles.stepName, { color: theme.text }]}>{step.name}</Text>
              <Text selectable style={[styles.stepText, { color: theme.textSecondary }]}>
                {formatCalculationText(step.formula)}
              </Text>
              <Text selectable style={[styles.stepFormula, { color: theme.text }]}>
                {formatCalculationText(step.substitution)} = {formatNumber(step.result)}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const theme = useTheme();
  const { session, loading: authLoading } = useAuth();
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loadedUserId, setLoadedUserId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [expandedId, setExpandedId] = useState('');
  const requestId = useRef(0);

  const loadHistory = useCallback(async () => {
    if (!session) return;
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${getApiUrl()}/api/v1/history`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
        cache: 'no-store',
      });
      if (!response.ok) {
        if (response.status === 401) throw new Error('Your sign-in has expired. Please sign in again.');
        const apiError = (await response.json()) as ApiError;
        throw new Error(apiError.message || `Could not load history (${response.status}).`);
      }
      const history = (await response.json()) as HistoryEntry[];
      if (currentRequestId !== requestId.current) return;
      setEntries(history);
      setLoadedUserId(session.user.id);
    } catch (cause) {
      if (currentRequestId !== requestId.current) return;
      setEntries([]);
      setLoadedUserId(session.user.id);
      setError(
        cause instanceof TypeError
          ? 'Unable to reach the history API. Check that it is running and EXPO_PUBLIC_API_URL is configured.'
          : cause instanceof Error
            ? cause.message
            : 'Could not load saved calculations.',
      );
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (!session) {
      requestId.current += 1;
      return;
    }
    const timer = setTimeout(() => void loadHistory(), 0);
    return () => {
      clearTimeout(timer);
      requestId.current += 1;
    };
  }, [loadHistory, session]);

  async function deleteEntry(entry: HistoryEntry) {
    if (!session) return;
    setDeletingId(entry.id);
    setError('');
    try {
      const response = await fetch(`${getApiUrl()}/api/v1/history/${entry.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!response.ok) {
        if (response.status === 401) throw new Error('Your sign-in has expired. Please sign in again.');
        const apiError = (await response.json()) as ApiError;
        throw new Error(apiError.message || `Could not delete calculation (${response.status}).`);
      }
      setEntries((current) => current.filter(({ id }) => id !== entry.id));
      setExpandedId((current) => current === entry.id ? '' : current);
    } catch (cause) {
      setError(
        cause instanceof TypeError
          ? 'Unable to reach the history API.'
          : cause instanceof Error
            ? cause.message
            : 'Could not delete this calculation.',
      );
    } finally {
      setDeletingId('');
    }
  }

  function confirmDelete(entry: HistoryEntry) {
    Alert.alert('Delete calculation?', `Delete “${entry.title}” from your history?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void deleteEntry(entry) },
    ]);
  }

  const awaitingHistory = authLoading || (session !== null && loadedUserId !== session.user.id);

  return (
    <SafeAreaView
      style={StyleSheet.flatten([styles.safeArea, { backgroundColor: theme.background }])}
      edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <AppHeader label="YOUR WORKSPACE" />
          <View style={styles.heading}>
            <View style={styles.headingText}>
              <Text style={[styles.kicker, { color: theme.teal }]}>YOUR WORKSPACE</Text>
              <Text style={[styles.title, { color: theme.text }]}>Saved calculations</Text>
              <Text style={[styles.description, { color: theme.textSecondary }]}>
                Calculations you chose to keep, ready when you need them.
              </Text>
            </View>
            <Link href="/" asChild>
              <Pressable style={StyleSheet.flatten([styles.newButton, { backgroundColor: theme.tealDark }])}>
                <Text style={styles.newButtonText}>New</Text>
                <Text style={styles.newButtonArrow}>↗</Text>
              </Pressable>
            </Link>
          </View>

          {awaitingHistory ? (
            <View style={[styles.stateCard, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
              <ActivityIndicator color={theme.teal} />
              <Text style={[styles.stateText, { color: theme.textSecondary }]}>Loading your saved calculations…</Text>
            </View>
          ) : !session ? (
            <View style={[styles.stateCard, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
              <Text style={[styles.emptyTriangle, { color: theme.teal }]}>△</Text>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>Sign in to view your history</Text>
              <Text style={[styles.stateText, { color: theme.textSecondary }]}>
                Your saved calculations are private to your account.
              </Text>
              <Link href="/login" asChild>
                <Pressable style={StyleSheet.flatten([styles.stateButton, { backgroundColor: theme.tealDark }])}>
                  <Text style={styles.stateButtonText}>Sign in</Text>
                </Pressable>
              </Link>
            </View>
          ) : loading ? (
            <View style={[styles.stateCard, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
              <ActivityIndicator color={theme.teal} />
              <Text style={[styles.stateText, { color: theme.textSecondary }]}>Loading your saved calculations…</Text>
            </View>
          ) : error && entries.length === 0 ? (
            <View style={[styles.stateCard, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
              <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>
              <Pressable onPress={() => void loadHistory()} style={[styles.stateButton, { backgroundColor: theme.tealDark }]}>
                <Text style={styles.stateButtonText}>Try again</Text>
              </Pressable>
            </View>
          ) : entries.length === 0 ? (
            <View style={[styles.stateCard, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
              <Text style={[styles.emptyTriangle, { color: theme.teal }]}>△</Text>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>No saved calculations yet</Text>
              <Text style={[styles.stateText, { color: theme.textSecondary }]}>
                Calculate a triangle, then choose “Save to history” to keep it here.
              </Text>
              <Link href="/" asChild>
                <Pressable style={StyleSheet.flatten([styles.stateButton, { backgroundColor: theme.tealDark }])}>
                  <Text style={styles.stateButtonText}>Go to calculator</Text>
                </Pressable>
              </Link>
            </View>
          ) : (
            <>
              {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
              <Pressable
                accessibilityRole="button"
                onPress={() => void loadHistory()}
                disabled={loading}
                style={styles.refreshButton}>
                <Text style={[styles.refreshText, { color: theme.teal }]}>
                  {loading ? 'Refreshing…' : 'Refresh history'}
                </Text>
              </Pressable>
              {entries.map((entry) => {
                const isExpanded = expandedId === entry.id;
                const { calculation } = entry;
                return (
                  <View
                    key={entry.id}
                    style={[styles.entryCard, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
                    <View style={styles.entryHeading}>
                      <View style={styles.entryTitleBlock}>
                        <Text style={[styles.entryTitle, { color: theme.text }]}>{entry.title}</Text>
                        <Text style={[styles.entryDate, { color: theme.textSecondary }]}>{formatDate(entry.createdAt)}</Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => confirmDelete(entry)}
                        disabled={deletingId === entry.id}
                        hitSlop={8}>
                        <Text style={styles.deleteText}>
                          {deletingId === entry.id ? 'Deleting…' : 'Delete'}
                        </Text>
                      </Pressable>
                    </View>
                    <View style={styles.coordinatesRow}>
                      {(['a', 'b', 'c'] as const).map((vertex) => (
                        <View key={vertex} style={[styles.coordinateChip, { backgroundColor: theme.background }]}>
                          <Text style={[styles.vertexText, { color: theme.teal }]}>{vertex.toUpperCase()}</Text>
                          <Text style={[styles.coordinateText, { color: theme.text }]}>
                            {formatPoint(calculation.vertices[vertex])}
                          </Text>
                        </View>
                      ))}
                    </View>
                    <View style={styles.metricsRow}>
                      <Text style={[styles.metricText, { color: theme.textSecondary }]}>
                        Area <Text style={[styles.metricValue, { color: theme.text }]}>{formatNumber(calculation.area)} sq units</Text>
                      </Text>
                      <Text style={[styles.metricText, { color: theme.textSecondary }]}>
                        Perimeter <Text style={[styles.metricValue, { color: theme.text }]}>{formatNumber(calculation.perimeter)} units</Text>
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded: isExpanded }}
                      onPress={() => setExpandedId(isExpanded ? '' : entry.id)}
                      style={[styles.equationsButton, { borderTopColor: theme.line }]}>
                      <Text style={[styles.equationsButtonText, { color: theme.text }]}>
                        Equations & working
                      </Text>
                      <Text style={[styles.stepCount, { color: theme.textSecondary }]}>
                        {calculation.steps.length} steps
                      </Text>
                      <Text style={[styles.chevron, { color: theme.teal }]}>{isExpanded ? '⌃' : '⌄'}</Text>
                    </Pressable>
                    {isExpanded ? <SavedCalculationDetails entry={entry} /> : null}
                  </View>
                );
              })}
              <Text style={[styles.limitNote, { color: theme.textSecondary }]}>
                Showing your 100 most recent saved calculations.
              </Text>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingBottom: 30 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 27, paddingBottom: 18 },
  headingText: { flex: 1 },
  kicker: { fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  title: { marginTop: 7, fontSize: 25, fontWeight: '600', letterSpacing: -0.8 },
  description: { marginTop: 7, fontSize: 12, lineHeight: 18 },
  newButton: { minHeight: 39, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 13, borderRadius: 8 },
  newButtonText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  newButtonArrow: { color: '#fff', fontSize: 14 },
  stateCard: { minHeight: 205, borderWidth: 1, borderRadius: 12, padding: 20, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  stateText: { marginTop: 9, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  emptyTriangle: { fontSize: 37, lineHeight: 45 },
  emptyTitle: { marginTop: 9, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  stateButton: { minHeight: 42, borderRadius: 8, paddingHorizontal: 18, marginTop: 16, alignItems: 'center', justifyContent: 'center' },
  stateButtonText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  errorText: { marginTop: 8, color: '#a14338', fontSize: 12, lineHeight: 18 },
  refreshButton: { alignSelf: 'flex-end', paddingVertical: 8, paddingLeft: 12 },
  refreshText: { fontSize: 11, fontWeight: '700' },
  entryCard: { borderWidth: 1, borderRadius: 11, padding: 14, marginBottom: 11 },
  entryHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  entryTitleBlock: { flex: 1 },
  entryTitle: { fontSize: 14, fontWeight: '700' },
  entryDate: { marginTop: 4, fontSize: 10 },
  deleteText: { color: '#a14338', fontSize: 10, fontWeight: '700' },
  coordinatesRow: { flexDirection: 'row', gap: 6, marginTop: 13 },
  coordinateChip: { flex: 1, minWidth: 0, borderRadius: 7, paddingVertical: 8, paddingHorizontal: 6, alignItems: 'center' },
  vertexText: { fontSize: 9, fontWeight: '700' },
  coordinateText: { marginTop: 3, fontSize: 10, fontWeight: '600' },
  metricsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 15, marginTop: 12 },
  metricText: { fontSize: 10 },
  metricValue: { fontSize: 10, fontWeight: '700' },
  equationsButton: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 9, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 13, paddingTop: 5 },
  equationsButtonText: { flex: 1, fontSize: 11, fontWeight: '700' },
  stepCount: { fontSize: 9 },
  chevron: { fontSize: 17, fontWeight: '700' },
  expandedContent: { paddingTop: 5 },
  detailsSection: { marginTop: 14 },
  sectionTitle: { marginBottom: 5, fontSize: 12, fontWeight: '700' },
  detailRow: { minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 7 },
  detailLabel: { flex: 1, fontSize: 10, lineHeight: 15 },
  detailValue: { flexShrink: 1, fontSize: 10, lineHeight: 15, fontWeight: '600', textAlign: 'right' },
  equationGroup: { borderWidth: 1, borderRadius: 8, padding: 10, marginTop: 9 },
  sideTitle: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  lineType: { marginTop: 10 },
  lineTypeTitle: { marginBottom: 2, fontSize: 10, fontWeight: '700' },
  stepRow: { flexDirection: 'row', gap: 9, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 10 },
  stepNumber: { fontSize: 10, fontWeight: '700' },
  stepBody: { flex: 1, gap: 4 },
  stepName: { fontSize: 10, fontWeight: '700' },
  stepText: { fontSize: 10, lineHeight: 15 },
  stepFormula: { fontSize: 10, lineHeight: 15 },
  limitNote: { marginTop: 5, fontSize: 9, textAlign: 'center' },
});
