export interface TelemetryConfig {
  activeAdapter: 'console' | 'noop';
  enabled: boolean;
  batchIntervalMs: number;
}

export interface FeatureFlagConfig {
  enableAdvancedAnalytics: boolean;
  enableExperimentalUI: boolean;
  enableDiagnosticsPanel: boolean;
  enableAuditLogging: boolean;
}

export interface DiagnosticsConfig {
  visible: boolean;
  logLevel: 'debug' | 'info' | 'warn' | 'error' | 'silent';
}

export interface LoggingConfig {
  level: 'debug' | 'info' | 'warn' | 'error' | 'silent';
  enableStackTraces: boolean;
}

export interface AppConfig {
  environment: 'development' | 'test' | 'production';
  telemetry: TelemetryConfig;
  featureFlags: FeatureFlagConfig;
  diagnostics: DiagnosticsConfig;
  logging: LoggingConfig;
}
