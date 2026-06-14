import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { DiagnosticsPanel } from '../../ui/components/diagnostics/DiagnosticsPanel';
import { DEFAULT_FLAGS } from '../../featureFlags';
import type { AutoSaveState } from '../../state';
import type { HealthReport } from '../../health';
import type { FeatureFlags } from '../../featureFlags';

const defaultAutoSave: AutoSaveState = {
  lastSavedAt: '2026-06-13T12:00:00Z',
  isSaving: false,
  saveError: null,
  unsavedChanges: false,
};

const defaultFlags: FeatureFlags = DEFAULT_FLAGS;

const defaultHealth: HealthReport = {
  status: 'healthy',
  checks: [
    { name: 'localStorage', status: 'healthy', message: 'OK' },
    { name: 'persistence', status: 'healthy', message: 'OK' },
  ],
};

describe('DiagnosticsPanel', () => {
  it('renders application version and schema version', () => {
    render(
      <DiagnosticsPanel
        autoSave={defaultAutoSave}
        health={null}
        metrics={[]}
        featureFlags={defaultFlags}
        errorCount={0}
        recoveryCount={0}
        auditCount={0}
        schemaVersion={2}
        appVersion="1.0.0"
      />,
    );

    expect(screen.getByText('Application')).toBeDefined();
    expect(screen.getByText('1.0.0')).toBeDefined();
    expect(screen.getByText('2')).toBeDefined();
  });

  it('shows save status', () => {
    render(
      <DiagnosticsPanel
        autoSave={{ ...defaultAutoSave, lastSavedAt: '2026-06-13T12:00:00Z' }}
        health={null}
        metrics={[]}
        featureFlags={defaultFlags}
        errorCount={0}
        recoveryCount={0}
        auditCount={0}
        schemaVersion={1}
      />,
    );

    expect(screen.getByText('Save Status')).toBeDefined();
    expect(screen.getByText('2026-06-13T12:00:00Z')).toBeDefined();
  });

  it('shows saving indicator', () => {
    render(
      <DiagnosticsPanel
        autoSave={{ ...defaultAutoSave, isSaving: true }}
        health={null}
        metrics={[]}
        featureFlags={defaultFlags}
        errorCount={0}
        recoveryCount={0}
        auditCount={0}
        schemaVersion={1}
      />,
    );

    expect(screen.getByText('Saving…')).toBeDefined();
  });

  it('shows save error when present', () => {
    render(
      <DiagnosticsPanel
        autoSave={{ ...defaultAutoSave, saveError: 'Quota exceeded', lastSavedAt: null }}
        health={null}
        metrics={[]}
        featureFlags={defaultFlags}
        errorCount={0}
        recoveryCount={0}
        auditCount={0}
        schemaVersion={1}
      />,
    );

    expect(screen.getByText('Error')).toBeDefined();
    expect(screen.getByText('Quota exceeded')).toBeDefined();
  });

  it('displays health report when provided', () => {
    render(
      <DiagnosticsPanel
        autoSave={defaultAutoSave}
        health={defaultHealth}
        metrics={[]}
        featureFlags={defaultFlags}
        errorCount={0}
        recoveryCount={0}
        auditCount={0}
        schemaVersion={1}
      />,
    );

    expect(screen.getByText('Health')).toBeDefined();
    expect(screen.getByText('healthy')).toBeDefined();
  });

  it('shows counts section', () => {
    render(
      <DiagnosticsPanel
        autoSave={defaultAutoSave}
        health={null}
        metrics={[]}
        featureFlags={defaultFlags}
        errorCount={5}
        recoveryCount={3}
        auditCount={12}
        schemaVersion={1}
      />,
    );

    expect(screen.getByText('Counts')).toBeDefined();
    expect(screen.getByText('5')).toBeDefined();
    expect(screen.getByText('3')).toBeDefined();
    expect(screen.getByText('12')).toBeDefined();
  });

  it('displays feature flag status', () => {
    const testFlags: FeatureFlags = {
      enableAdvancedAnalytics: true,
      enableExperimentalUI: false,
      enableDiagnosticsPanel: true,
      enableAuditLogging: false,
    };

    render(
      <DiagnosticsPanel
        autoSave={defaultAutoSave}
        health={null}
        metrics={[]}
        featureFlags={testFlags}
        errorCount={0}
        recoveryCount={0}
        auditCount={0}
        schemaVersion={1}
      />,
    );

    expect(screen.getByText('Feature Flags')).toBeDefined();
    expect(screen.getByText('ON')).toBeDefined();
    expect(screen.getByText('OFF')).toBeDefined();
  });

  it('shows recent metrics when available', () => {
    render(
      <DiagnosticsPanel
        autoSave={defaultAutoSave}
        health={null}
        metrics={[{ name: 'render', durationMs: 15.3, timestamp: '2026-06-13T12:00:00Z' }]}
        featureFlags={defaultFlags}
        errorCount={0}
        recoveryCount={0}
        auditCount={0}
        schemaVersion={1}
      />,
    );

    expect(screen.getByText('Recent Metrics')).toBeDefined();
    expect(screen.getByText('15.3ms')).toBeDefined();
  });

  it('does not show Recent Metrics section when empty', () => {
    render(
      <DiagnosticsPanel
        autoSave={defaultAutoSave}
        health={null}
        metrics={[]}
        featureFlags={defaultFlags}
        errorCount={0}
        recoveryCount={0}
        auditCount={0}
        schemaVersion={1}
      />,
    );

    expect(screen.queryByText('Recent Metrics')).toBeNull();
  });

  it('renders as a region with proper aria label', () => {
    render(
      <DiagnosticsPanel
        autoSave={defaultAutoSave}
        health={null}
        metrics={[]}
        featureFlags={defaultFlags}
        errorCount={0}
        recoveryCount={0}
        auditCount={0}
        schemaVersion={1}
      />,
    );

    const region = screen.getByRole('region');
    expect(region.getAttribute('aria-label')).toBe('Diagnostics panel');
  });
});
