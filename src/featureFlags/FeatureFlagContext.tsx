import { createContext } from 'react';
import type { FeatureFlags } from './flags';
import { DEFAULT_FLAGS } from './flags';

export const FeatureFlagContext = createContext<FeatureFlags>(DEFAULT_FLAGS);
