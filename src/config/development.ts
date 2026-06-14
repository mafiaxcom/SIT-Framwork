import type { AppConfig } from './types';

export const developmentConfig: AppConfig = {
  environment: 'development',
  telemetry: {
    activeAdapter: 'console',
    enabled: true,
    batchIntervalMs: 2000,
  },
  featureFlags: {
    enableAdvancedAnalytics: true,
    enableExperimentalUI: true,
    enableDiagnosticsPanel: true,
    enableAuditLogging: true,
  },
  diagnostics: {
    visible: true,
    logLevel: 'debug',
  },
  logging: {
    level: 'debug',
    enableStackTraces: true,
  },
};
