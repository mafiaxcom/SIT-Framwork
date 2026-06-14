import type { AppConfig } from './types';

export const testConfig: AppConfig = {
  environment: 'test',
  telemetry: {
    activeAdapter: 'noop',
    enabled: false,
    batchIntervalMs: 0,
  },
  featureFlags: {
    enableAdvancedAnalytics: true,
    enableExperimentalUI: false,
    enableDiagnosticsPanel: false,
    enableAuditLogging: false,
  },
  diagnostics: {
    visible: false,
    logLevel: 'silent',
  },
  logging: {
    level: 'silent',
    enableStackTraces: false,
  },
};
