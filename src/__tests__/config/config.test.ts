import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { appConfig } from '../../config';
import type { AppConfig } from '../../config/types';

describe('config module', () => {
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.stubEnv('NODE_ENV', originalEnv);
  });

  it('exports an AppConfig object', () => {
    expect(appConfig).toBeDefined();
    expect(appConfig.environment).toBeDefined();
    expect(appConfig.telemetry).toBeDefined();
    expect(appConfig.featureFlags).toBeDefined();
    expect(appConfig.diagnostics).toBeDefined();
    expect(appConfig.logging).toBeDefined();
  });

  it('has valid telemetry config shape', () => {
    const { telemetry } = appConfig;
    expect(['console', 'noop']).toContain(telemetry.activeAdapter);
    expect(typeof telemetry.enabled).toBe('boolean');
    expect(telemetry.batchIntervalMs).toBeGreaterThanOrEqual(0);
  });

  it('has valid feature flag config shape', () => {
    const { featureFlags } = appConfig;
    expect(typeof featureFlags.enableAdvancedAnalytics).toBe('boolean');
    expect(typeof featureFlags.enableDiagnosticsPanel).toBe('boolean');
    expect(typeof featureFlags.enableAuditLogging).toBe('boolean');
  });

  it('has valid diagnostics config', () => {
    const { diagnostics } = appConfig;
    expect(typeof diagnostics.visible).toBe('boolean');
    expect(['debug', 'info', 'warn', 'error', 'silent']).toContain(diagnostics.logLevel);
  });

  it('has valid logging config', () => {
    const { logging } = appConfig;
    expect(['debug', 'info', 'warn', 'error', 'silent']).toContain(logging.level);
    expect(typeof logging.enableStackTraces).toBe('boolean');
  });

  it('loads test config when NODE_ENV=test', async () => {
    vi.stubEnv('NODE_ENV', 'test');
    const { appConfig: testConfig } = await import('../../config');
    expect(testConfig.environment).toBe('test');
    expect(testConfig.telemetry.activeAdapter).toBe('noop');
    expect(testConfig.telemetry.enabled).toBe(false);
  });

  it('loads development config by default', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const { appConfig: devConfig } = await import('../../config');
    expect(devConfig.environment).toBe('development');
    expect(devConfig.telemetry.activeAdapter).toBe('console');
    expect(devConfig.telemetry.enabled).toBe(true);
  });

  it('loads production config for NODE_ENV=production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { appConfig: prodConfig } = await import('../../config');
    expect(prodConfig.environment).toBe('production');
    expect(prodConfig.featureFlags.enableDiagnosticsPanel).toBe(false);
    expect(prodConfig.featureFlags.enableExperimentalUI).toBe(false);
  });
});
