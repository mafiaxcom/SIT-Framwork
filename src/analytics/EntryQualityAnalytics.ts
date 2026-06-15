// ============================================================
// src/analytics/EntryQualityAnalytics.ts
//
// WR-1.2 Deliverable 5: Entry Quality Analytics.
//
// Measures entry compliance rates, rejection cause distributions,
// and entry sequence progression patterns.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles sessions without entry data
//   3. Deterministic — same input always same output
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import { EntrySequenceStatus, RejectionQuality, TradeDirection } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export interface EntryQualityReport {
  /** Number of sessions that reached the execution phase at all. */
  sessionsReachedExecution: number;
  /** Number of sessions where an entry sequence was created. */
  sessionsWithEntry: number;
  /** Percentage of execution sessions that reached entry. */
  entryRate: number;
  /** Number of sessions with confirmed entry (ENTERED status). */
  confirmedEntries: number;
  /** Entry rate specifically for confirmed vs attempted. */
  confirmationRate: number;
  /** Average time from break to retest (ms), for sessions with both timestamps. */
  averageBreakToRetestTimeMs: number | null;
  /** Average time from retest to entry (ms), for sessions with both timestamps. */
  averageRetestToEntryTimeMs: number | null;
  /** Distribution of rejection quality assessments. */
  rejectionQualityDistribution: { quality: string; count: number; percentage: number }[];
  /** Breakdown of sessions by final entry sequence status. */
  entrySequenceBreakdown: { status: string; count: number; percentage: number }[];
  /** Entry rates broken down by trade direction. */
  entryRateByDirection: { direction: string; sessions: number; entries: number; rate: number }[];
}

// ============================================================
// EntryQualityAnalytics Class
// ============================================================

export class EntryQualityAnalytics {
  /**
   * Compute entry quality metrics from a set of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns EntryQualityReport with entry compliance and quality data
   */
  computeReport(sessions: RealitySession[]): EntryQualityReport {
    const sessionsReachedExecution = sessions.filter(
      (s) =>
        s.entrySequence !== null ||
        s.currentPhase === 'EXECUTION' as any ||
        s.phaseTransitions.some((t) => t.toPhase === 'EXECUTION' as any),
    ).length;

    const sessionsWithEntry = sessions.filter((s) => s.entrySequence !== null).length;

    if (sessionsReachedExecution === 0) {
      return {
        sessionsReachedExecution: 0,
        sessionsWithEntry: 0,
        entryRate: 0,
        confirmedEntries: 0,
        confirmationRate: 0,
        averageBreakToRetestTimeMs: null,
        averageRetestToEntryTimeMs: null,
        rejectionQualityDistribution: [],
        entrySequenceBreakdown: [],
        entryRateByDirection: [],
      };
    }

    const entryRate = Math.round((sessionsWithEntry / sessionsReachedExecution) * 100);

    // ── Confirmed entries ──
    const confirmedEntries = sessions.filter(
      (s) => s.entrySequence?.status === EntrySequenceStatus.ENTERED,
    ).length;
    const confirmationRate =
      sessionsWithEntry > 0 ? Math.round((confirmedEntries / sessionsWithEntry) * 100) : 0;

    // ── Break → retest durations ──
    const breakToRetestDurations: number[] = [];
    const retestToEntryDurations: number[] = [];
    for (const session of sessions) {
      const es = session.entrySequence;
      if (es) {
        if (es.breakObservedAt && es.retestObservedAt) {
          const dur = es.retestObservedAt.getTime() - es.breakObservedAt.getTime();
          if (dur >= 0) breakToRetestDurations.push(dur);
        }
        if (es.retestObservedAt && es.enteredAt) {
          const dur = es.enteredAt.getTime() - es.retestObservedAt.getTime();
          if (dur >= 0) retestToEntryDurations.push(dur);
        }
      }
    }

    const averageBreakToRetestTimeMs =
      breakToRetestDurations.length > 0
        ? Math.round(breakToRetestDurations.reduce((s, d) => s + d, 0) / breakToRetestDurations.length)
        : null;

    const averageRetestToEntryTimeMs =
      retestToEntryDurations.length > 0
        ? Math.round(retestToEntryDurations.reduce((s, d) => s + d, 0) / retestToEntryDurations.length)
        : null;

    // ── Rejection quality distribution ──
    const rejectionCounts = new Map<string, number>();
    for (const session of sessions) {
      const rq = session.entrySequence?.rejectionQuality;
      if (rq) {
        rejectionCounts.set(rq, (rejectionCounts.get(rq) ?? 0) + 1);
      }
    }
    const totalRejectionRecords = [...rejectionCounts.values()].reduce((s, c) => s + c, 0);
    const rejectionQualityDistribution = [...rejectionCounts.entries()]
      .map(([quality, count]) => ({
        quality,
        count,
        percentage: totalRejectionRecords > 0 ? Math.round((count / totalRejectionRecords) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // ── Entry sequence status breakdown ──
    const statusCounts = new Map<string, number>();
    for (const session of sessions) {
      const status = session.entrySequence?.status;
      if (status) {
        statusCounts.set(status, (statusCounts.get(status) ?? 0) + 1);
      }
    }
    const totalStatusRecords = [...statusCounts.values()].reduce((s, c) => s + c, 0);
    const entrySequenceBreakdown = [...statusCounts.entries()]
      .map(([status, count]) => ({
        status,
        count,
        percentage: totalStatusRecords > 0 ? Math.round((count / totalStatusRecords) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // ── Entry rate by direction ──
    const directionBuckets = new Map<string, { sessions: number; entries: number }>();
    for (const direction of [TradeDirection.LONG, TradeDirection.SHORT]) {
      directionBuckets.set(direction, { sessions: 0, entries: 0 });
    }

    for (const session of sessions) {
      const dir = session.entrySequence?.direction;
      if (dir) {
        const bucket = directionBuckets.get(dir);
        if (bucket) {
          bucket.sessions++;
          if (session.entrySequence?.status === EntrySequenceStatus.ENTERED) {
            bucket.entries++;
          }
        }
      }
    }

    const entryRateByDirection = [...directionBuckets.entries()]
      .map(([direction, data]) => ({
        direction,
        sessions: data.sessions,
        entries: data.entries,
        rate: data.sessions > 0 ? Math.round((data.entries / data.sessions) * 100) : 0,
      }))
      .filter((d) => d.sessions > 0);

    return {
      sessionsReachedExecution,
      sessionsWithEntry,
      entryRate,
      confirmedEntries,
      confirmationRate,
      averageBreakToRetestTimeMs,
      averageRetestToEntryTimeMs,
      rejectionQualityDistribution,
      entrySequenceBreakdown,
      entryRateByDirection,
    };
  }
}
