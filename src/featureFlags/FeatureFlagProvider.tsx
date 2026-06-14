import React, { useMemo } from 'react';
import { FeatureFlagContext } from './FeatureFlagContext';
import type { FeatureFlags } from './flags';
import { DEFAULT_FLAGS } from './flags';

export interface FeatureFlagProviderProps {
  overrides?: Partial<FeatureFlags>;
  children: React.ReactNode;
}

export function FeatureFlagProvider({ overrides = {}, children }: FeatureFlagProviderProps) {
  const value = useMemo<FeatureFlags>(
    () => ({ ...DEFAULT_FLAGS, ...overrides }),
    [overrides],
  );

  return (
    <FeatureFlagContext.Provider value={value}>
      {children}
    </FeatureFlagContext.Provider>
  );
}
