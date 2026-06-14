/**
 * ApplicationHealthService — monitors the health of key
 * application subsystems and exposes a unified status.
 */

export type HealthStatus = 'healthy' | 'warning' | 'critical';

export interface HealthCheck {
  name: string;
  status: HealthStatus;
  message: string;
}

export interface HealthReport {
  status: HealthStatus;
  checks: HealthCheck[];
}

export interface HealthDependencies {
  checkLocalStorage: () => boolean;
  getPersistenceStatus: () => { available: boolean; error: string | null };
  getMigrationStatus: () => { applied: number; failed: number };
  getErrorQueueStatus: () => { count: number; hasFatal: boolean };
  getAutoSaveStatus: () => { healthy: boolean; lastError: string | null };
}

export class ApplicationHealthService {
  private deps: HealthDependencies;

  constructor(deps: HealthDependencies) {
    this.deps = deps;
  }

  check(): HealthReport {
    const checks: HealthCheck[] = [];

    // 1. localStorage availability
    const lsOk = this.deps.checkLocalStorage();
    checks.push({
      name: 'localStorage',
      status: lsOk ? 'healthy' : 'critical',
      message: lsOk ? 'localStorage is accessible' : 'localStorage is not available',
    });

    // 2. Persistence status
    const ps = this.deps.getPersistenceStatus();
    checks.push({
      name: 'persistence',
      status: ps.available ? 'healthy' : 'critical',
      message: ps.error ?? (ps.available ? 'Persistence layer is operational' : ''),
    });

    // 3. Migration status
    const ms = this.deps.getMigrationStatus();
    checks.push({
      name: 'migrations',
      status: ms.failed > 0 ? 'warning' : 'healthy',
      message: `${ms.applied} migrations applied${ms.failed > 0 ? `, ${ms.failed} failed` : ''}`,
    });

    // 4. Error queue health
    const eq = this.deps.getErrorQueueStatus();
    checks.push({
      name: 'error-queue',
      status: eq.hasFatal ? 'critical' : eq.count > 10 ? 'warning' : 'healthy',
      message: `${eq.count} active errors${eq.hasFatal ? ' (includes FATAL)' : ''}`,
    });

    // 5. Auto-save health
    const as = this.deps.getAutoSaveStatus();
    checks.push({
      name: 'auto-save',
      status: as.healthy ? 'healthy' : 'warning',
      message: as.lastError ?? (as.healthy ? 'Auto-save is operational' : ''),
    });

    const overall = this.aggregateStatus(checks);
    return { status: overall, checks };
  }

  private aggregateStatus(checks: HealthCheck[]): HealthStatus {
    if (checks.some((c) => c.status === 'critical')) return 'critical';
    if (checks.some((c) => c.status === 'warning')) return 'warning';
    return 'healthy';
  }
}
