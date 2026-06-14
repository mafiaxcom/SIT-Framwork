import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { FeatureFlagProvider, FeatureFlagContext } from '../../featureFlags';
import { DEFAULT_FLAGS } from '../../featureFlags/flags';

describe('FeatureFlagProvider', () => {
  it('provides default flags when no overrides given', () => {
    let capturedFlags: any = null;
    render(
      <FeatureFlagProvider>
        <FeatureFlagContext.Consumer>
          {(value) => {
            capturedFlags = value;
            return null;
          }}
        </FeatureFlagContext.Consumer>
      </FeatureFlagProvider>,
    );

    expect(capturedFlags).toEqual(DEFAULT_FLAGS);
  });

  it('merges overrides with defaults', () => {
    let capturedFlags: any = null;
    render(
      <FeatureFlagProvider overrides={{ enableDiagnosticsPanel: true }}>
        <FeatureFlagContext.Consumer>
          {(value) => {
            capturedFlags = value;
            return null;
          }}
        </FeatureFlagContext.Consumer>
      </FeatureFlagProvider>,
    );

    expect(capturedFlags.enableDiagnosticsPanel).toBe(true);
    expect(capturedFlags.enableAdvancedAnalytics).toBe(DEFAULT_FLAGS.enableAdvancedAnalytics);
  });

  it('does not mutate default flags object', () => {
    render(
      <FeatureFlagProvider overrides={{ enableDiagnosticsPanel: true }}>
        <FeatureFlagContext.Consumer>
          {() => null}
        </FeatureFlagContext.Consumer>
      </FeatureFlagProvider>,
    );

    expect(DEFAULT_FLAGS.enableDiagnosticsPanel).toBe(false);
  });
});
