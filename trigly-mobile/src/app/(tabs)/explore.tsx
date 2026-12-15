import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { useCalculation } from '@/context/calculation-context';
import { useTheme } from '@/hooks/use-theme';
import { formatNumber, formatPoint } from '@/lib/format';

function DetailRow({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.detailRow, { borderBottomColor: theme.line }]}>
      <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

function InsightCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
      <Text style={[styles.cardTitle, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.cardSubtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
      <View style={[styles.detailList, { borderTopColor: theme.line }]}>{children}</View>
    </View>
  );
}

export default function ExploreScreen() {
  const theme = useTheme();
  const { result } = useCalculation();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <AppHeader label="GEOMETRY INSIGHTS" />

          <View style={styles.heading}>
            <Text style={[styles.eyebrow, { color: theme.teal }]}>
              {result ? '03 / EXPLORE' : 'BUILT FOR CLARITY'}
            </Text>
            <Text style={[styles.title, { color: theme.text }]}>
              {result ? 'The details, at a glance.' : 'A little more about your triangle.'}
            </Text>
            <Text style={[styles.description, { color: theme.textSecondary }]}>
              {result
                ? 'Every measurement is based on your three coordinate points.'
                : 'Calculate a triangle to reveal its measurements, centers, and circles here.'}
            </Text>
          </View>

          {result ? (
            <>
              <View style={styles.metricsGrid}>
                {[
                  ['Area', `${formatNumber(result.area)} sq units`],
                  ['Perimeter', `${formatNumber(result.perimeter)} units`],
                ].map(([label, value]) => (
                  <View
                    key={label}
                    style={[styles.metricCard, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
                    <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>{label}</Text>
                    <Text style={[styles.metricValue, { color: theme.text }]}>{value}</Text>
                  </View>
                ))}
              </View>

              <InsightCard title="Sides & angles" subtitle="Opposite each matching vertex">
                <DetailRow
                  label="Side a · angle A"
                  value={`${formatNumber(result.sides.a)} units · ${formatNumber(result.angles.a)}°`}
                />
                <DetailRow
                  label="Side b · angle B"
                  value={`${formatNumber(result.sides.b)} units · ${formatNumber(result.angles.b)}°`}
                />
                <DetailRow
                  label="Side c · angle C"
                  value={`${formatNumber(result.sides.c)} units · ${formatNumber(result.angles.c)}°`}
                />
              </InsightCard>

              <InsightCard title="Triangle centers" subtitle="Four points with special properties">
                <DetailRow label="Centroid · G" value={formatPoint(result.centers.centroid)} />
                <DetailRow label="Incenter · I" value={formatPoint(result.centers.incenter)} />
                <DetailRow label="Orthocenter · H" value={formatPoint(result.centers.orthocenter)} />
                <DetailRow label="Circumcenter · O" value={formatPoint(result.centers.circumcenter)} />
              </InsightCard>

              <InsightCard title="Inscribed & circumscribed" subtitle="Circles around and within your triangle">
                <DetailRow label="Incircle radius" value={`${formatNumber(result.incircle.radius)} units`} />
                <DetailRow label="Incircle area" value={`${formatNumber(result.incircle.area)} sq units`} />
                <DetailRow
                  label="Circumcircle radius"
                  value={`${formatNumber(result.circumcircle.radius)} units`}
                />
                <DetailRow
                  label="Circumcircle area"
                  value={`${formatNumber(result.circumcircle.area)} sq units`}
                />
              </InsightCard>
            </>
          ) : (
            <>
              <View style={[styles.emptyCard, { backgroundColor: theme.backgroundElement, borderColor: theme.line }]}>
                <View style={[styles.emptyIcon, { backgroundColor: theme.tealSoft }]}>
                  <Text style={[styles.emptyTriangle, { color: theme.teal }]}>△</Text>
                </View>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>Your insights will show up here</Text>
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  Start with three distinct, non-collinear points. Trigly will calculate the triangle and map out its
                  properties.
                </Text>
                <Link href="/" asChild>
                  <Pressable
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.calculateLink,
                      { backgroundColor: theme.tealDark },
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.calculateLinkText}>Open calculator</Text>
                    <Text style={styles.calculateArrow}>↗</Text>
                  </Pressable>
                </Link>
              </View>

              <View style={[styles.guideCard, { backgroundColor: theme.tealSoft }]}>
                <Text style={[styles.eyebrow, { color: theme.tealDark }]}>WHAT YOU CAN EXPLORE</Text>
                <Text style={[styles.guideItem, { color: theme.text }]}>01  Side lengths and angles</Text>
                <Text style={[styles.guideItem, { color: theme.text }]}>02  Centroid, incenter, and more</Text>
                <Text style={[styles.guideItem, { color: theme.text }]}>03  Inscribed and circumscribed circles</Text>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingBottom: 28 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 },
  heading: { paddingTop: 30, paddingBottom: 20 },
  eyebrow: { fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  title: { marginTop: 8, fontSize: 27, lineHeight: 34, fontWeight: '600', letterSpacing: -0.8 },
  description: { marginTop: 8, fontSize: 13, lineHeight: 20 },
  metricsGrid: { flexDirection: 'row', gap: 9, marginBottom: 12 },
  metricCard: { flex: 1, minHeight: 82, borderWidth: 1, borderRadius: 10, padding: 13, justifyContent: 'center' },
  metricLabel: { fontSize: 10, marginBottom: 6 },
  metricValue: { fontSize: 16, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 11, padding: 16, marginBottom: 11 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  cardSubtitle: { fontSize: 10, marginTop: 4, marginBottom: 12 },
  detailList: { borderTopWidth: StyleSheet.hairlineWidth },
  detailRow: {
    minHeight: 41,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 9,
  },
  detailLabel: { flex: 1, fontSize: 11, lineHeight: 16 },
  detailValue: { flexShrink: 1, fontSize: 11, lineHeight: 16, fontWeight: '600', textAlign: 'right' },
  emptyCard: { borderWidth: 1, borderRadius: 13, padding: 19, alignItems: 'flex-start' },
  emptyIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  emptyTriangle: { fontSize: 28, fontWeight: '600', lineHeight: 32 },
  emptyTitle: { marginTop: 16, fontSize: 17, fontWeight: '700' },
  emptyText: { marginTop: 7, fontSize: 12, lineHeight: 19 },
  calculateLink: {
    width: '100%',
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 9,
    marginTop: 17,
  },
  calculateLinkText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  calculateArrow: { color: '#fff', fontSize: 16 },
  pressed: { opacity: 0.82 },
  guideCard: { borderRadius: 12, padding: 17, marginTop: 12 },
  guideItem: { marginTop: 11, fontSize: 12, fontWeight: '600' },
});
