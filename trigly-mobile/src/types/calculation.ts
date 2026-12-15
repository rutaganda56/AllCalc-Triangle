export type Point = { x: number; y: number };

export type LineEquation = {
  vector: string;
  implicit: string;
  parametric: string;
  symmetric: string;
  slopeIntercept: string;
  normal: string;
  polar: string;
  interceptForm: string;
};

export type SideLineEquations = {
  side: LineEquation;
  median: LineEquation;
  altitude: LineEquation;
  perpendicularBisector: LineEquation;
};

export type CalculationResponse = {
  vertices: { a: Point; b: Point; c: Point };
  sides: { a: number; b: number; c: number };
  angles: { a: number; b: number; c: number };
  area: number;
  perimeter: number;
  centers: {
    centroid: Point;
    incenter: Point;
    orthocenter: Point;
    circumcenter: Point;
  };
  incircle: { center: Point; radius: number; area: number; equation: string };
  circumcircle: { center: Point; radius: number; area: number; equation: string };
  lines: { bySide: Record<string, SideLineEquations> };
  steps: { name: string; formula: string; substitution: string; result: number }[];
};

export type HistoryEntry = {
  id: string;
  title: string;
  calculation: CalculationResponse;
  createdAt: string;
};

export type CoordinateKey = 'x1' | 'y1' | 'x2' | 'y2' | 'x3' | 'y3';
export type Coordinates = Record<CoordinateKey, string>;
export type ApiError = {
  message?: string;
  details?: Record<string, string>;
};

export const initialCoordinates: Coordinates = {
  x1: '0',
  y1: '0',
  x2: '6',
  y2: '0',
  x3: '2',
  y3: '5',
};
