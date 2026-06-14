import type { AppConfig } from './types';

export const productionConfig: AppConfig = {
  environment: 'production',
  telemetry: {
    activeAdapter: 'console',
    enabled: true,
    batchIntervalMs: 5000,
  },
  featureFlags: {
    enableAdvancedAnalytics: true,
    enableExperimentalUI: false,
    enableDiagnosticsPanel: false,
    enableAuditLogging: true,
  },
  diagnostics: {
    visible: false,
    logLevel: 'warn',
  },
  logging: {
    level: 'warn',
    enableStackTraces: false,
  },
};
