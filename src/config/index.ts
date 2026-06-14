import type { AppConfig } from './types';
import { developmentConfig } from './development';
import { testConfig } from './test';
import { productionConfig } from './production';

export type { AppConfig, TelemetryConfig, FeatureFlagConfig, DiagnosticsConfig, LoggingConfig } from './types';

declare const process: { env: { NODE_ENV?: string } } | undefined;
const env = (typeof process !== 'undefined' && process.env?.NODE_ENV) || 'development';

function loadConfig(): AppConfig {
  switch (env) {
    case 'test':
      return testConfig;
    case 'production':
      return productionConfig;
    default:
      return developmentConfig;
  }
}

export const appConfig: AppConfig = loadConfig();
