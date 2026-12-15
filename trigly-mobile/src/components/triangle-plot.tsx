import { useWindowDimensions, View, StyleSheet, Text } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { formatPoint } from '@/lib/format';
import type { CalculationResponse, Point } from '@/types/calculation';

type PlotPoint = Point & { label: string; color: string; plotX: number; plotY: number };

const vertexColors = ['#187a6f', '#b88742', '#7488a3'];

export function TrianglePlot({ data }: { data: CalculationResponse | null }) {
  const { width: screenWidth } = useWindowDimensions();
  const theme = useTheme();
  const width = Math.max(220, Math.min(screenWidth - 72, 420));
  const height = 210;
  const padding = 28;
  const vertices = data
    ? [
        { ...data.vertices.a, label: 'A', color: vertexColors[0] },
        { ...data.vertices.b, label: 'B', color: vertexColors[1] },
        { ...data.vertices.c, label: 'C', color: vertexColors[2] },
      ]
    : [
        { x: 0, y: 0, label: 'A', color: vertexColors[0] },
        { x: 6, y: 0, label: 'B', color: vertexColors[1] },
        { x: 2, y: 5, label: 'C', color: vertexColors[2] },
      ];
  const minX = Math.min(...vertices.map(({ x }) => x));
  const maxX = Math.max(...vertices.map(({ x }) => x));
  const minY = Math.min(...vertices.map(({ y }) => y));
  const maxY = Math.max(...vertices.map(({ y }) => y));
  const rangeX = maxX - minX || 1;
  const rangeY = maxY - minY || 1;
  const scale = Math.min((width - padding * 2) / rangeX, (height - padding * 2) / rangeY);
  const offsetX = (width - rangeX * scale) / 2;
  const offsetY = (height - rangeY * scale) / 2;
  const plotPoints: PlotPoint[] = vertices.map((point) => ({
    ...point,
    plotX: offsetX + (point.x - minX) * scale,
    plotY: height - offsetY - (point.y - minY) * scale,
  }));
  const centroid = data
    ? {
        x: offsetX + (data.centers.centroid.x - minX) * scale,
        y: height - offsetY - (data.centers.centroid.y - minY) * scale,
      }
    : null;

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={
        data
          ? `Triangle with vertices ${plotPoints
              .map(({ label, x, y }) => `${label} at ${formatPoint({ x, y })}`)
              .join(', ')}`
          : 'Sample triangle preview'
      }
      style={[
        styles.plot,
        { width, height, backgroundColor: theme.background, borderColor: theme.line },
      ]}>
      {[1, 2, 3].map((step) => (
        <View
          key={`horizontal-${step}`}
          pointerEvents="none"
          style={[styles.gridLine, styles.horizontalGrid, { top: `${step * 25}%`, backgroundColor: theme.line }]}
        />
      ))}
      {[1, 2, 3].map((step) => (
        <View
          key={`vertical-${step}`}
          pointerEvents="none"
          style={[styles.gridLine, styles.verticalGrid, { left: `${step * 25}%`, backgroundColor: theme.line }]}
        />
      ))}

      {plotPoints.map((point, index) => {
        const nextPoint = plotPoints[(index + 1) % plotPoints.length];
        const deltaX = nextPoint.plotX - point.plotX;
        const deltaY = nextPoint.plotY - point.plotY;
        const length = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const angle = Math.atan2(deltaY, deltaX);

        return (
          <View
            key={`edge-${point.label}`}
            pointerEvents="none"
            style={[
              styles.edge,
              {
                left: (point.plotX + nextPoint.plotX) / 2 - length / 2,
                top: (point.plotY + nextPoint.plotY) / 2,
                width: length,
                backgroundColor: theme.teal,
                transform: [{ rotate: `${angle}rad` }],
              },
            ]}
          />
        );
      })}

      {plotPoints.map((point) => (
        <View
          key={point.label}
          pointerEvents="none"
          style={[
            styles.vertex,
            {
              left: point.plotX - 6,
              top: point.plotY - 6,
              backgroundColor: point.color,
            },
          ]}>
          <Text style={[styles.vertexLabel, { color: theme.text }]}>{point.label}</Text>
        </View>
      ))}

      {centroid && (
        <View
          pointerEvents="none"
          style={[
            styles.centroid,
            { left: centroid.x - 4, top: centroid.y - 4, backgroundColor: theme.tealDark },
          ]}>
          <Text style={[styles.centroidLabel, { color: theme.textSecondary }]}>G</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  plot: {
    position: 'relative',
    alignSelf: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: 12,
  },
  gridLine: {
    position: 'absolute',
    opacity: 0.7,
  },
  horizontalGrid: {
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  verticalGrid: {
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
  },
  edge: {
    position: 'absolute',
    height: 2,
    borderRadius: 2,
  },
  vertex: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  vertexLabel: {
    position: 'absolute',
    left: 9,
    bottom: 8,
    fontSize: 11,
    fontWeight: '700',
  },
  centroid: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  centroidLabel: {
    position: 'absolute',
    left: 10,
    top: 1,
    fontSize: 10,
    fontWeight: '700',
  },
});
