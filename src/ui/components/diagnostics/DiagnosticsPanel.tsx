/**
 * DiagnosticsPanel — developer-facing panel showing application
 * version, schema version, save status, error counts, recovery
 * stats, performance metrics, and active feature flags.
 *
 * Only visible when enableDiagnosticsPanel feature flag is on.
 */

import React, { useMemo } from 'react';
import type { AutoSaveState } from '../../../state';
import type { HealthReport } from '../../../health';
import type { PerformanceMetricEntry } from '../../hooks/usePerformanceMetrics';
import type { FeatureFlags } from '../../../featureFlags';
import type { AuditEntry } from '../../../audit';

const panelStyle: React.CSSProperties = {
  background: '#1e293b',
  color: '#e2e8f0',
  fontSize: '0.75rem',
  fontFamily: 'monospace',
  padding: '12px',
  borderRadius: '6px',
  maxHeight: '400px',
  overflow: 'auto',
};

const sectionStyle: React.CSSProperties = {
  marginBottom: 12,
};

const headingStyle: React.CSSProperties = {
  fontSize: '0.8rem',
  fontWeight: 700,
  color: '#60a5fa',
  marginBottom: 4,
  textTransform: 'uppercase',
};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  padding: '2px 0',
};

const labelStyle: React.CSSProperties = {
  color: '#94a3b8',
};

const valueStyle: React.CSSProperties = {
  color: '#e2e8f0',
};

const statusDot: Record<string, React.CSSProperties> = {
  healthy: { color: '#22c55e' },
  warning: { color: '#eab308' },
  critical: { color: '#ef4444' },
};

export interface DiagnosticsPanelProps {
  autoSave: AutoSaveState;
  health: HealthReport | null;
  metrics: PerformanceMetricEntry[];
  featureFlags: FeatureFlags;
  errorCount: number;
  recoveryCount: number;
  auditCount: number;
  schemaVersion: number;
  appVersion?: string;
}

export function DiagnosticsPanel({
  autoSave,
  health,
  metrics,
  featureFlags,
  errorCount,
  recoveryCount,
  auditCount,
  schemaVersion,
  appVersion = '1.0.0',
}: DiagnosticsPanelProps) {
  const recentMetrics = useMemo(() => metrics.slice(-10).reverse(), [metrics]);

  return (
    <div style={panelStyle} role="region" aria-label="Diagnostics panel">
      {/* App Info */}
      <div style={sectionStyle}>
        <div style={headingStyle}>Application</div>
        <div style={rowStyle}><span style={labelStyle}>Version</span><span style={valueStyle}>{appVersion}</span></div>
        <div style={rowStyle}><span style={labelStyle}>Schema Version</span><span style={valueStyle}>{schemaVersion}</span></div>
      </div>

      {/* Save Status */}
      <div style={sectionStyle}>
        <div style={headingStyle}>Save Status</div>
        <div style={rowStyle}><span style={labelStyle}>Status</span><span style={valueStyle}>{autoSave.isSaving ? 'Saving…' : autoSave.saveError ? 'Error' : autoSave.unsavedChanges ? 'Unsaved' : autoSave.lastSavedAt ? 'Saved' : 'Never'}</span></div>
        <div style={rowStyle}><span style={labelStyle}>Last Saved</span><span style={valueStyle}>{autoSave.lastSavedAt ?? '—'}</span></div>
        {autoSave.saveError && <div style={rowStyle}><span style={labelStyle}>Error</span><span style={valueStyle}>{autoSave.saveError}</span></div>}
      </div>

      {/* Health */}
      {health && (
        <div style={sectionStyle}>
          <div style={headingStyle}>Health</div>
          <div style={rowStyle}>
            <span style={labelStyle}>Overall</span>
            <span style={{ ...valueStyle, ...(statusDot[health.status] ?? {}) }}>
              {health.status}
            </span>
          </div>
          {health.checks.map((c) => (
            <div key={c.name} style={rowStyle}>
              <span style={labelStyle}>{c.name}</span>
              <span style={{ ...valueStyle, ...(statusDot[c.status] ?? {}) }} title={c.message}>
                {c.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Counts */}
      <div style={sectionStyle}>
        <div style={headingStyle}>Counts</div>
        <div style={rowStyle}><span style={labelStyle}>Active Errors</span><span style={valueStyle}>{errorCount}</span></div>
        <div style={rowStyle}><span style={labelStyle}>Recovery Events</span><span style={valueStyle}>{recoveryCount}</span></div>
        <div style={rowStyle}><span style={labelStyle}>Audit Entries</span><span style={valueStyle}>{auditCount}</span></div>
      </div>

      {/* Performance Metrics */}
      {recentMetrics.length > 0 && (
        <div style={sectionStyle}>
          <div style={headingStyle}>Recent Metrics</div>
          {recentMetrics.map((m, i) => (
            <div key={`${m.name}-${i}`} style={rowStyle}>
              <span style={labelStyle}>{m.name}</span>
              <span style={valueStyle}>{m.durationMs.toFixed(1)}ms</span>
            </div>
          ))}
        </div>
      )}

      {/* Feature Flags */}
      <div style={sectionStyle}>
        <div style={headingStyle}>Feature Flags</div>
        {(Object.keys(featureFlags) as Array<keyof FeatureFlags>).map((key) => (
          <div key={key} style={rowStyle}>
            <span style={labelStyle}>{key}</span>
            <span style={{ ...valueStyle, color: featureFlags[key] ? '#22c55e' : '#ef4444' }}>
              {featureFlags[key] ? 'ON' : 'OFF'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
