import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { CalculationResponse } from '@/types/calculation';

type CalculationContextValue = {
  result: CalculationResponse | null;
  setResult: (result: CalculationResponse | null) => void;
};

const CalculationContext = createContext<CalculationContextValue | null>(null);

export function CalculationProvider({ children }: { children: ReactNode }) {
  const [result, setResult] = useState<CalculationResponse | null>(null);
  const value = useMemo(() => ({ result, setResult }), [result]);

  return <CalculationContext.Provider value={value}>{children}</CalculationContext.Provider>;
}

export function useCalculation() {
  const context = useContext(CalculationContext);
  if (!context) {
    throw new Error('useCalculation must be used within a CalculationProvider.');
  }
  return context;
}
