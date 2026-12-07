import type { Point } from '@/types/calculation';

const calculationNumberFormat = new Intl.NumberFormat('en', {
  maximumFractionDigits: 3,
});

export function formatNumber(value: number) {
  return calculationNumberFormat.format(value);
}

export function formatPoint(point: Point) {
  return `(${formatNumber(point.x)}, ${formatNumber(point.y)})`;
}

export function formatCalculationText(value: string) {
  return value.replace(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi, (number) => {
    if (!/[.e]/i.test(number)) return number;
    const parsed = Number(number);
    return Number.isFinite(parsed) ? formatNumber(parsed) : number;
  });
}
