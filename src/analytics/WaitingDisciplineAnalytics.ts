// ============================================================
// src/analytics/WaitingDisciplineAnalytics.ts
//
// WR-1.2 Deliverable 4: Waiting Discipline Analytics.
//
// Measures waiting phase duration distributions, identifies
// premature exits, and tracks whether traders wait until
// price arrives at KPOI.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles sessions without waiting data
//   3. Deterministic — same input always same output
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export interface WaitingDurationPercentile {
  p50: number;
  p75: number;
  p90: number;
  p95: number;
  p99: number;
}

export interface PrematureExitEntry {
  /** The departure phase the session moved to. */
  departedTo: string;
  count: number;
  /** Percentage of all waiting-phase sessions that exited prematurely to this destination. */
  percentage: number;
}

export interface WaitingDisciplineReport {
  /** Number of sessions that ever entered the waiting phase. */
  sessionsWithWaiting: number;
  /** Number of sessions that have a non-null waitingState. */
  sessionsWithWaitingState: number;
  /** Average waiting duration in milliseconds (among sessions with start→POI contact timing). */
  averageWaitingDurationMs: number;
  /** Median waiting duration in milliseconds. */
  medianWaitingDurationMs: number;
  /** Minimum waiting duration in milliseconds. */
  minWaitingDurationMs: number;
  /** Maximum waiting duration in milliseconds. */
  maxWaitingDurationMs: number;
  /** Duration percentiles (among sessions with measurable waiting duration). */
  percentiles: WaitingDurationPercentile;
  /** Number of sessions that left waiting phase without reaching KPOI (premature exit). */
  prematureExits: number;
  /** Breakdown of premature exit destinations. */
  prematureExitBreakdown: PrematureExitEntry[];
  /** Number of sessions that reached KPOI contact. */
  sessionsThatWaitedUntilKpoi: number;
  /** Percentage of waiting sessions that reached KPOI. */
  kpoiArrivalRate: number;
}

// ============================================================
// Helpers
// ============================================================

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(index, sorted.length - 1))];
}

function median(sorted: number[]): number {
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : sorted[mid];
}

// ============================================================
// WaitingDisciplineAnalytics Class
// ============================================================

export class WaitingDisciplineAnalytics {
  /**
   * Compute waiting discipline metrics from a set of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns WaitingDisciplineReport with duration and discipline data
   */
  computeReport(sessions: RealitySession[]): WaitingDisciplineReport {
    const sessionsWithWaiting = sessions.filter(
      (s) => s.currentPhase === 'WAITING' as any ||
        s.waitingState !== null ||
        s.phaseTransitions.some((t) => t.toPhase === 'WAITING' as any),
    ).length;

    const sessionsWithWaitingState = sessions.filter((s) => s.waitingState !== null).length;

    if (sessionsWithWaiting === 0) {
      return {
        sessionsWithWaiting: 0,
        sessionsWithWaitingState: 0,
        averageWaitingDurationMs: 0,
        medianWaitingDurationMs: 0,
        minWaitingDurationMs: 0,
        maxWaitingDurationMs: 0,
        percentiles: { p50: 0, p75: 0, p90: 0, p95: 0, p99: 0 },
        prematureExits: 0,
        prematureExitBreakdown: [],
        sessionsThatWaitedUntilKpoi: 0,
        kpoiArrivalRate: 0,
      };
    }

    // ── Waiting durations ──
    // Compute from session creation → POI contact (best proxy for waiting phase duration).
    const durations: number[] = [];
    for (const session of sessions) {
      if (session.createdAt && session.poiContact?.contactObservedAt) {
        const dur = session.poiContact.contactObservedAt.getTime() - session.createdAt.getTime();
        if (dur >= 0) {
          durations.push(dur);
        }
      }
    }

    const sorted = [...durations].sort((a, b) => a - b);
    const avgDur =
      durations.length > 0
        ? Math.round(durations.reduce((sum, d) => sum + d, 0) / durations.length)
        : 0;

    // ── Premature exits ──
    // A premature exit occurs when a session leaves waiting phase
    // without a POI contact being recorded.
    const prematureExitMap = new Map<string, number>();
    for (const session of sessions) {
      const hadWaitingTransition = session.phaseTransitions.some(
        (t) => t.toPhase === 'WAITING' as any,
      );
      if (!hadWaitingTransition) continue;

      const hasKpoiContact = session.poiContact !== null;
      if (!hasKpoiContact) {
        // Find where they went after waiting
        const waitingIdx = session.phaseTransitions.findIndex(
          (t) => t.toPhase === 'WAITING' as any,
        );
        const nextTransition = session.phaseTransitions[waitingIdx + 1];
        const destination = nextTransition?.toPhase ?? 'UNKNOWN';
        prematureExitMap.set(destination, (prematureExitMap.get(destination) ?? 0) + 1);
      }
    }

    const prematureExits = [...prematureExitMap.values()].reduce((sum, c) => sum + c, 0);
    const prematureExitBreakdown: PrematureExitEntry[] = [...prematureExitMap.entries()]
      .map(([departedTo, count]) => ({
        departedTo,
        count,
        percentage: prematureExits > 0 ? Math.round((count / prematureExits) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // ── KPOI arrival ──
    const sessionsThatWaitedUntilKpoi = sessions.filter(
      (s) => s.poiContact !== null,
    ).length;
    const kpoiArrivalRate = Math.round((sessionsThatWaitedUntilKpoi / sessionsWithWaiting) * 100);

    return {
      sessionsWithWaiting,
      sessionsWithWaitingState,
      averageWaitingDurationMs: avgDur,
      medianWaitingDurationMs: median(sorted),
      minWaitingDurationMs: sorted.length > 0 ? sorted[0] : 0,
      maxWaitingDurationMs: sorted.length > 0 ? sorted[sorted.length - 1] : 0,
      percentiles: {
        p50: percentile(sorted, 50),
        p75: percentile(sorted, 75),
        p90: percentile(sorted, 90),
        p95: percentile(sorted, 95),
        p99: percentile(sorted, 99),
      },
      prematureExits,
      prematureExitBreakdown,
      sessionsThatWaitedUntilKpoi,
      kpoiArrivalRate,
    };
  }
}
