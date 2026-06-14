import { useContext } from 'react';
import { FeatureFlagContext } from './FeatureFlagContext';
import type { FeatureFlags } from './flags';

export function useFeatureFlag(): FeatureFlags {
  return useContext(FeatureFlagContext);
}

export function useFeatureFlagValue<K extends keyof FeatureFlags>(key: K): FeatureFlags[K] {
  const flags = useContext(FeatureFlagContext);
  return flags[key];
}
