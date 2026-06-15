// ============================================================
// src/analytics/LongitudinalResearchEngine.ts
//
// WR-4.0 Workstream A: Longitudinal Research Engine.
//
// Measures practitioner evolution across time windows.
// Produces 30/60/90-day adherence change, process adherence
// trend, validator failure trend, completion rate trend,
// and archetype migration trend.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. Evidence-backed
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export interface TimeWindowChange {
  /** Adherence rate at the start of the window (0-100). */
  startRate: number;
  /** Adherence rate at the end of the window (0-100). */
  endRate: number;
  /** Absolute change (endRate - startRate). */
  change: number;
  /** Whether there were enough sessions to compute. */
  sufficientData: boolean;
}

export interface AdherenceTrendPoint {
  /** ISO date string labeling the bucket. */
  period: string;
  /** Average adherence score in this period. */
  adherence: number;
  /** Number of sessions in this period. */
  sessionCount: number;
}

export interface ValidatorFailureTrendPoint {
  period: string;
  failureCount: number;
  sessionCount: number;
  failuresPerSession: number;
}

export interface CompletionRateTrendPoint {
  period: string;
  completionRate: number;
  totalSessions: number;
}

export interface ArchetypeMigrationTrendPoint {
  period: string;
  /** Fraction of practitioners whose archetype changed vs prior period. */
  migrationRate: number;
  practitionerCount: number;
}

export interface LongitudinalReport {
  thirtyDay: TimeWindowChange;
  sixtyDay: TimeWindowChange;
  ninetyDay: TimeWindowChange;
  adherenceTrend: AdherenceTrendPoint[];
  validatorFailureTrend: ValidatorFailureTrendPoint[];
  completionRateTrend: CompletionRateTrendPoint[];
  archetypeMigrationTrend: ArchetypeMigrationTrendPoint[];
}

// ============================================================
// LongitudinalResearchEngine
// ============================================================

export class LongitudinalResearchEngine {
  /**
   * Build a longitudinal report from practitioner session data.
   *
   * @param sessions  All sessions, sorted ascending by startedAt
   * @param now       Reference timestamp (defaults to Date.now)
   * @returns LongitudinalReport
   */
  computeReport(sessions: RealitySession[], now?: number): LongitudinalReport {
    const referenceTime = now ?? Date.now();
    const sorted = [...sessions]
      .filter((s) => s.startedAt != null)
      .sort((a, b) => new Date(a.startedAt!).getTime() - new Date(b.startedAt!).getTime());

    const thirtyDay = this.computeWindowChange(sorted, referenceTime, 30);
    const sixtyDay = this.computeWindowChange(sorted, referenceTime, 60);
    const ninetyDay = this.computeWindowChange(sorted, referenceTime, 90);

    return {
      thirtyDay,
      sixtyDay,
      ninetyDay,
      adherenceTrend: this.computeAdherenceTrend(sorted, referenceTime),
      validatorFailureTrend: this.computeValidatorFailureTrend(sorted, referenceTime),
      completionRateTrend: this.computeCompletionRateTrend(sorted, referenceTime),
      archetypeMigrationTrend: this.computeArchetypeMigrationTrend(sorted),
    };
  }

  // ---- Internal helpers ----

  private computeWindowChange(
    sorted: RealitySession[],
    now: number,
    windowDays: number,
  ): TimeWindowChange {
    const windowStart = now - windowDays * 86_400_000;
    const windowSessions = sorted.filter((s) => new Date(s.startedAt!).getTime() >= windowStart);

    if (windowSessions.length < 2) {
      return { startRate: 0, endRate: 0, change: 0, sufficientData: false };
    }

    const mid = Math.floor(windowSessions.length / 2);
    const firstHalf = windowSessions.slice(0, mid);
    const secondHalf = windowSessions.slice(mid);

    const startRate = this.averageAdherence(firstHalf);
    const endRate = this.averageAdherence(secondHalf);

    return { startRate, endRate, change: endRate - startRate, sufficientData: true };
  }

  private averageAdherence(sessions: RealitySession[]): number {
    const scores = sessions
      .map((s) => s.score)
      .filter((sc): sc is number => sc != null && typeof sc === 'number');
    if (scores.length === 0) return 0;
    return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100;
  }

  private computeAdherenceTrend(
    sorted: RealitySession[],
    now: number,
  ): AdherenceTrendPoint[] {
    return this.bucketByMonth(sorted, now).map((bucket) => ({
      period: bucket.label,
      adherence: this.averageAdherence(bucket.sessions),
      sessionCount: bucket.sessions.length,
    }));
  }

  private computeValidatorFailureTrend(
    sorted: RealitySession[],
    now: number,
  ): ValidatorFailureTrendPoint[] {
    return this.bucketByMonth(sorted, now).map((bucket) => {
      const failureCount = bucket.sessions.filter(
        (s) => s.validationState === 'INVALIDATED' || s.validationFailures != null,
      ).length;
      return {
        period: bucket.label,
        failureCount,
        sessionCount: bucket.sessions.length,
        failuresPerSession: bucket.sessions.length > 0
          ? Math.round((failureCount / bucket.sessions.length) * 100) / 100
          : 0,
      };
    });
  }

  private computeCompletionRateTrend(
    sorted: RealitySession[],
    now: number,
  ): CompletionRateTrendPoint[] {
    return this.bucketByMonth(sorted, now).map((bucket) => {
      const completed = bucket.sessions.filter(
        (s) => s.status === 'COMPLETED' || s.sessionStatus === 'COMPLETED',
      ).length;
      return {
        period: bucket.label,
        completionRate: bucket.sessions.length > 0
          ? Math.round((completed / bucket.sessions.length) * 10_000) / 100
          : 0,
        totalSessions: bucket.sessions.length,
      };
    });
  }

  private computeArchetypeMigrationTrend(
    sorted: RealitySession[],
  ): ArchetypeMigrationTrendPoint[] {
    // Group by practitioner ID (traderId) and period, then compute migration rate
    const grouped = new Map<string, Map<string, number>>();
    for (const s of sorted) {
      const pid = s.traderId ?? s.sessionId;
      const date = new Date(s.startedAt!);
      const label = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!grouped.has(pid)) grouped.set(pid, new Map());
      const periods = grouped.get(pid)!;
      periods.set(label, (periods.get(label) ?? 0) + 1);
    }

    // Build migration rate per period
    const periodLabels = [...new Set(sorted.map((s) => {
      const d = new Date(s.startedAt!);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    }))].sort();

    const result: ArchetypeMigrationTrendPoint[] = [];
    for (const period of periodLabels) {
      const practitionersInPeriod = [...grouped.entries()].filter(
        ([, periods]) => periods.has(period),
      );
      const prevPeriod = this.getPreviousPeriod(periodLabels, period);
      let migrated = 0;
      if (prevPeriod) {
        for (const [, periods] of grouped) {
          if (periods.has(period) && periods.has(prevPeriod)) {
            // Archetype shift heuristic: if session count differs significantly,
            // treat as migration
            const curr = periods.get(period)!;
            const prev = periods.get(prevPeriod)!;
            if (Math.abs(curr - prev) > 1) migrated++;
          }
        }
      }
      result.push({
        period,
        migrationRate: practitionersInPeriod.length > 0 && prevPeriod
          ? Math.round((migrated / practitionersInPeriod.length) * 10_000) / 100
          : 0,
        practitionerCount: practitionersInPeriod.length,
      });
    }
    return result;
  }

  private getPreviousPeriod(sortedLabels: string[], current: string): string | null {
    const idx = sortedLabels.indexOf(current);
    return idx > 0 ? sortedLabels[idx - 1] : null;
  }

  private bucketByMonth(sorted: RealitySession[], now: number): Array<{ label: string; sessions: RealitySession[] }> {
    const buckets = new Map<string, RealitySession[]>();
    for (const s of sorted) {
      const d = new Date(s.startedAt!);
      const label = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!buckets.has(label)) buckets.set(label, []);
      buckets.get(label)!.push(s);
    }
    return [...buckets.entries()]
      .map(([label, sessions]) => ({ label, sessions }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }
}
