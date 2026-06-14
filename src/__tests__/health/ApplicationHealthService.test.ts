import { describe, it, expect, beforeEach } from 'vitest';
import { ApplicationHealthService } from '../../health';
import type { HealthDependencies } from '../../health';

function createHealthyDeps(): HealthDependencies {
  return {
    checkLocalStorage: () => true,
    getPersistenceStatus: () => ({ available: true, error: null }),
    getMigrationStatus: () => ({ applied: 2, failed: 0 }),
    getErrorQueueStatus: () => ({ count: 0, hasFatal: false }),
    getAutoSaveStatus: () => ({ healthy: true, lastError: null }),
  };
}

describe('ApplicationHealthService', () => {
  let deps: HealthDependencies;
  let service: ApplicationHealthService;

  beforeEach(() => {
    deps = createHealthyDeps();
    service = new ApplicationHealthService(deps);
  });

  it('reports healthy when all checks pass', () => {
    const report = service.check();
    expect(report.status).toBe('healthy');
    expect(report.checks).toHaveLength(5);
  });

  it('reports critical when localStorage fails', () => {
    deps.checkLocalStorage = () => false;
    const report = service.check();
    expect(report.status).toBe('critical');
    expect(report.checks.find((c) => c.name === 'localStorage')?.status).toBe('critical');
  });

  it('reports critical when persistence fails', () => {
    deps.getPersistenceStatus = () => ({ available: false, error: 'Storage full' });
    const report = service.check();
    expect(report.status).toBe('critical');
  });

  it('reports warning when migrations have failures', () => {
    deps.getMigrationStatus = () => ({ applied: 3, failed: 1 });
    const report = service.check();
    expect(report.status).toBe('warning');
    expect(report.checks.find((c) => c.name === 'migrations')?.status).toBe('warning');
  });

  it('reports warning when error queue has many errors', () => {
    deps.getErrorQueueStatus = () => ({ count: 15, hasFatal: false });
    const report = service.check();
    expect(report.status).toBe('warning');
  });

  it('reports critical when error queue has fatal errors', () => {
    deps.getErrorQueueStatus = () => ({ count: 1, hasFatal: true });
    const report = service.check();
    expect(report.status).toBe('critical');
    expect(report.checks.find((c) => c.name === 'error-queue')?.status).toBe('critical');
  });

  it('reports warning when auto-save has error', () => {
    deps.getAutoSaveStatus = () => ({ healthy: false, lastError: 'Quota exceeded' });
    const report = service.check();
    expect(report.status).toBe('warning');
  });

  it('includes descriptive messages in each check', () => {
    const report = service.check();
    for (const check of report.checks) {
      expect(check.message).toBeTruthy();
    }
  });

  it('returns no more than 5 checks', () => {
    const report = service.check();
    expect(report.checks.length).toBeLessThanOrEqual(5);
  });

  it('returns at least one check', () => {
    const report = service.check();
    expect(report.checks.length).toBeGreaterThanOrEqual(1);
  });
});
