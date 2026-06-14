/**
 * Error analytics — tracks error occurrence, retry, and recovery
 * events through the telemetry system.
 *
 * Integrates with Milestone 8 error infrastructure.
 */

import { TelemetryEventType } from './EventTypes';
import type { TelemetryContextValue } from './TelemetryProvider';

export interface ErrorAnalyticsMetrics {
  errorsPerSession: number;
  fatalErrorRate: number;
  recoverySuccessRate: number;
}

export class ErrorAnalytics {
  private telemetry: TelemetryContextValue;
  private errorCount = 0;
  private fatalCount = 0;
  private recoveryAttempts = 0;
  private recoverySuccesses = 0;
  private retryAttempts = 0;
  private retrySuccesses = 0;

  constructor(telemetry: TelemetryContextValue) {
    this.telemetry = telemetry;
  }

  trackError(code: string, severity: string, recoverable: boolean): void {
    this.errorCount++;
    if (severity === 'FATAL') this.fatalCount++;
    this.telemetry.track(TelemetryEventType.ERROR_OCCURRED, {
      code,
      severity,
      recoverable,
    });
  }

  trackRetry(code: string): void {
    this.retryAttempts++;
    this.telemetry.track(TelemetryEventType.ERROR_RETRY, { code });
  }

  trackRetrySuccess(code: string): void {
    this.retrySuccesses++;
    this.telemetry.track(TelemetryEventType.ERROR_RETRY_SUCCESS, { code });
  }

  trackRecoveryAttempted(method: string): void {
    this.recoveryAttempts++;
    this.telemetry.track(TelemetryEventType.RECOVERY_ATTEMPTED, { method });
  }

  trackRecoverySuccess(method: string): void {
    this.recoverySuccesses++;
    this.telemetry.track(TelemetryEventType.RECOVERY_SUCCESS, { method });
  }

  getMetrics(): ErrorAnalyticsMetrics {
    return {
      errorsPerSession: this.errorCount,
      fatalErrorRate: this.errorCount > 0 ? this.fatalCount / this.errorCount : 0,
      recoverySuccessRate:
        this.recoveryAttempts > 0 ? this.recoverySuccesses / this.recoveryAttempts : 0,
    };
  }

  reset(): void {
    this.errorCount = 0;
    this.fatalCount = 0;
    this.recoveryAttempts = 0;
    this.recoverySuccesses = 0;
    this.retryAttempts = 0;
    this.retrySuccesses = 0;
  }
}
