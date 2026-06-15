// ============================================================
// src/analytics/SessionBenchmarkEngine.ts
//
// WR-1.4 Deliverable 1: SessionBenchmarkEngine.
//
// Compares individual sessions against certified platform
// averages. Provides deterministic, null-safe, read-only
// benchmarking of adherence, waiting discipline, and entry
// quality against historical session data.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles empty/missing data gracefully
//   3. Deterministic — same input always same output
//   4. No recommendations — observations only, no trade advice
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import { ProcessAdherenceAnalytics } from './ProcessAdherenceAnalytics';
import { WaitingDisciplineAnalytics } from './WaitingDisciplineAnalytics';
import { EntryQualityAnalytics } from './EntryQualityAnalytics';

// ============================================================
// Types
// ============================================================

export interface SessionBenchmarkReport {
  sessionId: string;

  /** Target session's adherence rate (percentage). */
  adherenceComparison: number;
  /** Target session's waiting KPOI arrival rate (percentage, 0 if no waiting). */
  waitingComparison: number;
  /** Target session's entry confirmation rate (percentage, 0 if no entry). */
  entryComparison: number;

  /** Overall category vs historical average. */
  benchmarkCategory:
    | 'ABOVE_BASELINE'
    | 'AT_BASELINE'
    | 'BELOW_BASELINE';
}

// ============================================================
// Constants
// ============================================================

/** Threshold above/below historical average to be considered AT_BASELINE. */
const BASELINE_TOLERANCE_PCT = 10;

// ============================================================
// SessionBenchmarkEngine Class
// ============================================================

export class SessionBenchmarkEngine {
  /**
   * Benchmark a specific session against historical averages.
   *
   * The target session is excluded from the historical calculation
   * to avoid self-comparison bias.
   *
   * @param targetSessionId  ID of the session to benchmark
   * @param allSessions      All available sessions (must include target)
   * @returns SessionBenchmarkReport or null if target not found
   */
  benchmark(
    targetSessionId: string,
    allSessions: RealitySession[],
  ): SessionBenchmarkReport | null {
    if (allSessions.length === 0) {
      return null;
    }

    const targetSession = allSessions.find((s) => s.id === targetSessionId);
    if (!targetSession) {
      return null;
    }

    // Separate target from historical sessions
    const historicalSessions = allSessions.filter(
      (s) => s.id !== targetSessionId,
    );

    // ── Adherence comparison ──
    const adherenceAnalytics = new ProcessAdherenceAnalytics();
    const historicalAdherence = adherenceAnalytics.computeReport(historicalSessions);
    const targetAdherence = adherenceAnalytics.computeReport([targetSession]);

    const historicalAvgAdherence = historicalAdherence.overallAdherenceRate;
    const targetAdherenceValue = targetAdherence.overallAdherenceRate;

    // ── Waiting comparison ──
    const waitingAnalytics = new WaitingDisciplineAnalytics();
    const historicalWaiting = waitingAnalytics.computeReport(historicalSessions);
    const targetWaiting = waitingAnalytics.computeReport([targetSession]);

    const historicalAvgWaiting = historicalWaiting.kpoiArrivalRate;
    const targetWaitingValue = targetWaiting.kpoiArrivalRate;

    // ── Entry comparison ──
    const entryAnalytics = new EntryQualityAnalytics();
    const historicalEntry = entryAnalytics.computeReport(historicalSessions);
    const targetEntry = entryAnalytics.computeReport([targetSession]);

    const historicalAvgEntry = historicalEntry.confirmationRate;
    const targetEntryValue = targetEntry.confirmationRate;

    // ── Composite benchmark category ──
    // Average the 3 comparison deltas to determine overall category
    const deltas: number[] = [];

    if (historicalSessions.length >= 1 && historicalAvgAdherence > 0) {
      deltas.push(targetAdherenceValue - historicalAvgAdherence);
    }
    if (historicalSessions.length >= 1 && historicalAvgWaiting > 0) {
      deltas.push(targetWaitingValue - historicalAvgWaiting);
    }
    if (historicalSessions.length >= 1 && historicalAvgEntry > 0) {
      deltas.push(targetEntryValue - historicalAvgEntry);
    }

    let benchmarkCategory: SessionBenchmarkReport['benchmarkCategory'];

    if (deltas.length === 0) {
      // No historical data to compare against
      benchmarkCategory = 'AT_BASELINE';
    } else {
      const avgDelta = deltas.reduce((sum, d) => sum + d, 0) / deltas.length;
      if (avgDelta > BASELINE_TOLERANCE_PCT) {
        benchmarkCategory = 'ABOVE_BASELINE';
      } else if (avgDelta < -BASELINE_TOLERANCE_PCT) {
        benchmarkCategory = 'BELOW_BASELINE';
      } else {
        benchmarkCategory = 'AT_BASELINE';
      }
    }

    return {
      sessionId: targetSessionId,
      adherenceComparison: targetAdherenceValue,
      waitingComparison: targetWaitingValue,
      entryComparison: targetEntryValue,
      benchmarkCategory,
    };
  }
}
