import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { FeatureFlagProvider, useFeatureFlag, useFeatureFlagValue } from '../../featureFlags';

function AllFlagsDisplay() {
  const flags = useFeatureFlag();
  return (
    <ul>
      {Object.entries(flags).map(([key, val]) => (
        <li key={key} data-testid={`flag-${key}`}>
          {key}: {val ? 'ON' : 'OFF'}
        </li>
      ))}
    </ul>
  );
}

function SingleFlagDisplay({ name }: { name: 'enableDiagnosticsPanel' }) {
  const value = useFeatureFlagValue(name);
  return <span data-testid="single-flag">{value ? 'ON' : 'OFF'}</span>;
}

describe('useFeatureFlag', () => {
  it('returns all default flags without provider', () => {
    render(<AllFlagsDisplay />);
    expect(screen.getByTestId('flag-enableDiagnosticsPanel').textContent).toContain('OFF');
    expect(screen.getByTestId('flag-enableAdvancedAnalytics').textContent).toContain('ON');
  });

  it('reflects overridden value', () => {
    render(
      <FeatureFlagProvider overrides={{ enableDiagnosticsPanel: true }}>
        <AllFlagsDisplay />
      </FeatureFlagProvider>,
    );
    expect(screen.getByTestId('flag-enableDiagnosticsPanel').textContent).toContain('ON');
  });
});

describe('useFeatureFlagValue', () => {
  it('returns single flag value', () => {
    render(<SingleFlagDisplay name="enableDiagnosticsPanel" />);
    expect(screen.getByTestId('single-flag').textContent).toBe('OFF');
  });

  it('returns overridden single value', () => {
    render(
      <FeatureFlagProvider overrides={{ enableDiagnosticsPanel: true }}>
        <SingleFlagDisplay name="enableDiagnosticsPanel" />
      </FeatureFlagProvider>,
    );
    expect(screen.getByTestId('single-flag').textContent).toBe('ON');
  });
});
