import { useState } from 'react';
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
import { TrianglePlot } from '@/components/triangle-plot';
import { useAuth } from '@/context/auth-context';
import { useCalculation } from '@/context/calculation-context';
import { useTheme } from '@/hooks/use-theme';
import { formatNumber } from '@/lib/format';
import {
  initialCoordinates,
  type ApiError,
  type CalculationResponse,
  type CoordinateKey,
  type Coordinates,
} from '@/types/calculation';
import { Link } from 'expo-router';

const coordinateGroups: {
  vertex: string;
  x: CoordinateKey;
  y: CoordinateKey;
  color: string;
}[] = [
  { vertex: 'A', x: 'x1', y: 'y1', color: '#187a6f' },
  { vertex: 'B', x: 'x2', y: 'y2', color: '#b88742' },
  { vertex: 'C', x: 'x3', y: 'y3', color: '#7488a3' },
];

function MetricCard({ label, value, unit }: { label: string; value: string; unit: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.metricCard, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
      <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>{label}</Text>
      <Text style={[styles.metricValue, { color: theme.text }]}>
        {value} <Text style={[styles.metricUnit, { color: theme.textSecondary }]}>{unit}</Text>
      </Text>
    </View>
  );
}

export default function CalculatorScreen() {
  const theme = useTheme();
  const { session } = useAuth();
  const { result, setResult } = useCalculation();
  const [coordinates, setCoordinates] = useState<Coordinates>(initialCoordinates);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  function updateCoordinate(key: CoordinateKey, value: string) {
    setCoordinates((current) => ({ ...current, [key]: value }));
    setResult(null);
    setError('');
    setSavedMessage('');
    setSaveError('');
  }

  async function calculate() {
    setError('');
    setSavedMessage('');
    setSaveError('');
    const values = Object.entries(coordinates) as [CoordinateKey, string][];
    const invalidCoordinate = values.find(([, value]) => {
      const number = Number(value);
      return (
        value.trim() === '' ||
        !Number.isInteger(number) ||
        number < -2147483648 ||
        number > 2147483647
      );
    });

    if (invalidCoordinate) {
      setError(`${invalidCoordinate[0]} must be a whole number within the supported range.`);
      return;
    }

    setIsLoading(true);
    try {
      const apiUrl = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8081').replace(/\/$/, '');
      const payload = Object.fromEntries(
        values.map(([key, value]) => [key, Number(value)]),
      );
      const response = await fetch(`${apiUrl}/api/v1/calculations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const apiError = (await response.json()) as ApiError;
        const detail = Object.values(apiError.details ?? {})[0];
        throw new Error(detail || apiError.message || `Calculation failed (${response.status}).`);
      }

      setResult((await response.json()) as CalculationResponse);
    } catch (cause) {
      setError(
        cause instanceof TypeError
          ? 'Unable to reach the calculation API. Check that it is running and EXPO_PUBLIC_API_URL is set for this device.'
          : cause instanceof Error
            ? cause.message
            : 'Something went wrong while calculating this triangle.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function saveToHistory() {
    if (!session) return;
    setIsSaving(true);
    setSavedMessage('');
    setSaveError('');
    try {
      const apiUrl = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8081').replace(/\/$/, '');
      const payload = Object.fromEntries(
        Object.entries(coordinates).map(([key, value]) => [key, Number(value)]),
      );
      const response = await fetch(`${apiUrl}/api/v1/history`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Your sign-in has expired. Please sign in again before saving.');
        }
        const apiError = (await response.json()) as ApiError;
        throw new Error(apiError.message || `Could not save calculation (${response.status}).`);
      }
      setSavedMessage('Saved to your history.');
    } catch (cause) {
      setSaveError(
        cause instanceof TypeError
          ? 'Unable to reach the history API. Check that it is running and configured.'
          : cause instanceof Error
            ? cause.message
            : 'Could not save this calculation.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  function resetSample() {
    setCoordinates(initialCoordinates);
    setResult(null);
    setError('');
    setSavedMessage('');
    setSaveError('');
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoider}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            <AppHeader label="GEOMETRY STUDIO" />

            <View style={styles.intro}>
              <Text style={[styles.eyebrow, { color: theme.teal }]}>PRECISION GEOMETRY, MADE CLEAR</Text>
              <Text style={[styles.title, { color: theme.text }]}>Triangle Geometry Solver</Text>
              <Text style={[styles.description, { color: theme.textSecondary }]}>
                Enter three points to explore every measurement and geometric property.
              </Text>
            </View>

            <View style={[styles.panel, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
              <View style={styles.panelHeading}>
                <View>
                  <Text style={[styles.sectionKicker, { color: theme.teal }]}>01 / DEFINE</Text>
                  <Text style={[styles.panelTitle, { color: theme.text }]}>Your coordinates</Text>
                </View>
                <View style={[styles.coordinateBadge, { borderColor: theme.line }]}>
                  <Text style={[styles.badgeText, { color: theme.textSecondary }]}>XY PLANE</Text>
                </View>
              </View>
              <Text style={[styles.panelDescription, { color: theme.textSecondary }]}>
                Set an x and y coordinate for each vertex.
              </Text>

              <View style={styles.coordinateList}>
                {coordinateGroups.map(({ vertex, x, y, color }, index) => (
                  <View
                    key={vertex}
                    style={[
                      styles.coordinateRow,
                      { borderBottomColor: theme.line },
                      index === coordinateGroups.length - 1 && styles.lastCoordinateRow,
                    ]}>
                    <View style={[styles.vertexBadge, { backgroundColor: `${color}18` }]}>
                      <Text style={[styles.vertexBadgeText, { color }]}>{vertex}</Text>
                    </View>
                    {([['x', x], ['y', y]] as const).map(([axis, key]) => (
                      <View
                        key={axis}
                        style={[
                          styles.coordinateField,
                          { backgroundColor: theme.background, borderColor: theme.line },
                        ]}>
                        <Text style={[styles.axisLabel, { color: theme.textSecondary }]}>{axis}</Text>
                        <TextInput
                          accessibilityLabel={`Vertex ${vertex} ${axis} coordinate`}
                          style={[styles.coordinateInput, { color: theme.text }]}
                          value={coordinates[key]}
                          onChangeText={(value) => updateCoordinate(key, value)}
                          keyboardType="numbers-and-punctuation"
                          returnKeyType="done"
                          editable={!isLoading}
                          selectTextOnFocus
                          maxLength={12}
                        />
                      </View>
                    ))}
                    <Text style={[styles.coordinateIndex, { color: theme.textSecondary }]}>
                      0{index + 1}
                    </Text>
                  </View>
                ))}
              </View>

              {error ? (
                <View accessibilityRole="alert" style={styles.errorBox}>
                  <Text style={styles.errorMark}>!</Text>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                onPress={() => void calculate()}
                disabled={isLoading}
                style={({ pressed }) => [
                  styles.calculateButton,
                  { backgroundColor: theme.tealDark },
                  pressed && styles.pressed,
                  isLoading && styles.disabledButton,
                ]}>
                {isLoading ? <ActivityIndicator color="#ffffff" /> : null}
                <Text style={styles.calculateButtonText}>
                  {isLoading ? 'Calculating…' : 'Calculate triangle'}
                </Text>
                {!isLoading ? <Text style={styles.buttonArrow}>↗</Text> : null}
              </Pressable>

              <View style={styles.panelFooter}>
                <Text style={[styles.footnote, { color: theme.textSecondary }]}>
                  Points must be distinct and not collinear.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={resetSample}
                  disabled={isLoading}
                  hitSlop={8}>
                  <Text style={[styles.resetLink, { color: theme.teal }]}>Reset sample</Text>
                </Pressable>
              </View>
            </View>

            <View style={[styles.panel, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
              <View style={styles.panelHeading}>
                <View>
                  <Text style={[styles.sectionKicker, { color: theme.teal }]}>02 / VISUALIZE</Text>
                  <Text style={[styles.panelTitle, { color: theme.text }]}>
                    {result ? 'Your triangle' : 'A shape in space'}
                  </Text>
                </View>
                {result ? (
                  <View style={[styles.resultBadge, { backgroundColor: theme.tealSoft }]}>
                    <Text style={[styles.resultBadgeText, { color: theme.tealDark }]}>CALCULATED</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.plotWrap}>
                <TrianglePlot data={result} />
              </View>
              {result ? (
                <View style={styles.plotLegend}>
                  {coordinateGroups.map(({ vertex, color }, index) => {
                    const point = [result.vertices.a, result.vertices.b, result.vertices.c][index];
                    return (
                      <View key={vertex} style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: color }]} />
                        <Text style={[styles.legendText, { color: theme.textSecondary }]}>
                          {vertex} {`(${formatNumber(point.x)}, ${formatNumber(point.y)})`}
                        </Text>
                      </View>
                    );
                  })}
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: theme.tealDark }]} />
                    <Text style={[styles.legendText, { color: theme.textSecondary }]}>G Centroid</Text>
                  </View>
                </View>
              ) : (
                <Text style={[styles.previewHint, { color: theme.textSecondary }]}>
                  Your plotted triangle and its key points will appear here.
                </Text>
              )}
            </View>

            {result ? (
              <View style={styles.resultsSection}>
                <View style={styles.resultsHeading}>
                  <Text style={[styles.sectionKicker, { color: theme.teal }]}>03 / EXPLORE</Text>
                  <Text style={[styles.resultsTitle, { color: theme.text }]}>The details, at a glance.</Text>
                </View>
                <View style={styles.metricsGrid}>
                  <MetricCard label="Area" value={formatNumber(result.area)} unit="sq units" />
                  <MetricCard label="Perimeter" value={formatNumber(result.perimeter)} unit="units" />
                  <MetricCard
                    label="Longest side"
                    value={formatNumber(Math.max(result.sides.a, result.sides.b, result.sides.c))}
                    unit="units"
                  />
                </View>
                <Text style={[styles.resultsHint, { color: theme.textSecondary }]}>
                  Open the Insights tab for sides, angles, triangle centers, and circle measurements.
                </Text>
                <View style={styles.saveActions}>
                  {session ? (
                    <>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => void saveToHistory()}
                        disabled={isSaving}
                        style={({ pressed }) => [
                          styles.saveButton,
                          { backgroundColor: theme.tealDark },
                          pressed && styles.pressed,
                          isSaving && styles.disabledButton,
                        ]}>
                        {isSaving ? <ActivityIndicator color="#ffffff" /> : null}
                        <Text style={styles.saveButtonText}>
                          {isSaving ? 'Saving…' : 'Save to history'}
                        </Text>
                      </Pressable>
                      {savedMessage ? (
                        <Link href="/history" asChild>
                          <Pressable>
                            <Text style={[styles.saveSuccess, { color: theme.tealDark }]}>
                              {savedMessage} View history
                            </Text>
                          </Pressable>
                        </Link>
                      ) : null}
                      {saveError ? (
                        <Text accessibilityRole="alert" style={styles.saveError}>{saveError}</Text>
                      ) : null}
                    </>
                  ) : (
                    <Link href="/login" asChild>
                      <Pressable>
                        <Text style={[styles.saveHint, { color: theme.teal }]}>
                          Sign in to save this calculation to your history.
                        </Text>
                      </Pressable>
                    </Link>
                  )}
                </View>
              </View>
            ) : (
              <View style={[styles.howCard, { backgroundColor: theme.tealSoft }]}>
                <Text style={[styles.sectionKicker, { color: theme.tealDark }]}>BUILT FOR CLARITY</Text>
                <Text style={[styles.howTitle, { color: theme.text }]}>Three points. A whole new perspective.</Text>
                <Text style={[styles.howText, { color: theme.textSecondary }]}>
                  Define your vertices, see the shape come to life, then explore its measurements.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  keyboardAvoider: { flex: 1 },
  scrollContent: { paddingBottom: 28 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 },
  intro: { paddingTop: 29, paddingBottom: 22 },
  eyebrow: { fontSize: 9, fontWeight: '700', letterSpacing: 1.1, marginBottom: 10 },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '600', letterSpacing: -1.2 },
  description: { marginTop: 9, fontSize: 14, lineHeight: 21 },
  panel: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 17,
    marginBottom: 13,
  },
  panelHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sectionKicker: { fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  panelTitle: { marginTop: 5, fontSize: 18, fontWeight: '600', letterSpacing: -0.4 },
  coordinateBadge: { borderWidth: 1, borderRadius: 5, paddingVertical: 6, paddingHorizontal: 8 },
  badgeText: { fontSize: 8, fontWeight: '700', letterSpacing: 0.7 },
  panelDescription: { marginTop: 8, marginBottom: 10, fontSize: 12, lineHeight: 18 },
  coordinateList: { marginBottom: 14 },
  coordinateRow: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  lastCoordinateRow: { borderBottomWidth: 0 },
  vertexBadge: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  vertexBadgeText: { fontSize: 13, fontWeight: '700' },
  coordinateField: {
    flex: 1,
    minWidth: 0,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  axisLabel: { fontSize: 12, fontWeight: '600', marginRight: 5 },
  coordinateInput: { flex: 1, minWidth: 0, paddingVertical: 0, fontSize: 14, fontWeight: '600' },
  coordinateIndex: { width: 18, fontSize: 9, textAlign: 'right' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 11,
    marginBottom: 12,
    borderRadius: 8,
    backgroundColor: '#fff0ed',
  },
  errorMark: { color: '#a14338', fontWeight: '700' },
  errorText: { flex: 1, color: '#963d33', fontSize: 12, lineHeight: 18 },
  calculateButton: {
    minHeight: 48,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 16,
  },
  calculateButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  buttonArrow: { color: '#ffffff', fontSize: 17, fontWeight: '600' },
  pressed: { opacity: 0.82 },
  disabledButton: { opacity: 0.7 },
  panelFooter: { marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  footnote: { flex: 1, fontSize: 10, lineHeight: 15 },
  resetLink: { fontSize: 10, fontWeight: '700' },
  resultBadge: { borderRadius: 5, paddingVertical: 6, paddingHorizontal: 8 },
  resultBadgeText: { fontSize: 8, fontWeight: '700', letterSpacing: 0.6 },
  plotWrap: { marginTop: 15 },
  plotLegend: { marginTop: 13, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 10 },
  previewHint: { marginTop: 12, fontSize: 11, lineHeight: 16, textAlign: 'center' },
  resultsSection: { paddingTop: 9 },
  resultsHeading: { marginBottom: 12 },
  resultsTitle: { marginTop: 5, fontSize: 19, fontWeight: '600', letterSpacing: -0.5 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  metricCard: {
    flexGrow: 1,
    flexBasis: '46%',
    minHeight: 76,
    borderWidth: 1,
    borderRadius: 9,
    padding: 12,
    justifyContent: 'center',
  },
  metricLabel: { fontSize: 10, marginBottom: 5 },
  metricValue: { fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  metricUnit: { fontSize: 9, fontWeight: '500', letterSpacing: 0 },
  resultsHint: { marginTop: 11, fontSize: 11, lineHeight: 17 },
  saveActions: { alignItems: 'flex-start', marginTop: 11, gap: 9 },
  saveButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 15,
    borderRadius: 8,
  },
  saveButtonText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  saveSuccess: { fontSize: 11, fontWeight: '600' },
  saveError: { color: '#a14338', fontSize: 11, lineHeight: 16 },
  saveHint: { fontSize: 11, fontWeight: '600' },
  howCard: { borderRadius: 12, padding: 17, marginTop: 3 },
  howTitle: { marginTop: 7, fontSize: 16, fontWeight: '600' },
  howText: { marginTop: 6, fontSize: 12, lineHeight: 18 },
});
