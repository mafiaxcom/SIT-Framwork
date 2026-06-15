// ============================================================
// src/analytics/BenchmarkDatasetEngine.ts
//
// WR-3.0 Workstream E: Benchmark Dataset Framework.
//
// Creates platform benchmark datasets from session data with
// integrity validation, tier-based curation, and deterministic
// snapshot hashing for replay verification.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. Immutable snapshots — replay-compatible
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

/** Supported benchmark dataset tiers. */
export type BenchmarkTier = 100 | 250 | 500 | 1000;

export interface BenchmarkStatistics {
  totalSessions: number;
  completedCount: number;
  completionRate: number;
  averageAdherenceScore: number;
  medianAdherenceScore: number;
  adherenceStdDev: number;
  outcomeDistribution: Record<string, number>;
}

export interface BenchmarkIntegrityReport {
  valid: boolean;
  totalSessions: number;
  duplicateSessionIds: number;
  missingReviewCount: number;
  invalidDateCount: number;
  issues: string[];
}

export interface BenchmarkDatasetReport {
  tier: BenchmarkTier;
  benchmarkId: string;
  createdAt: string;
  snapshotHash: string;
  integrity: BenchmarkIntegrityReport;
  statistics: BenchmarkStatistics;
}

// ============================================================
// Helpers
// ============================================================

/** Compute a simple deterministic snapshot hash from session IDs and dates. */
function computeSnapshotHash(sessions: RealitySession[]): string {
  const parts = sessions.map(
    (s) => `${s.id}|${s.createdAt.getTime()}|${s.status}`,
  ).join('::');
  let hash = 2166136261;
  for (let i = 0; i < parts.length; i++) {
    hash ^= parts.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Compute median of sorted values. */
function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/** Compute population standard deviation. */
function stdDev(values: number[], mean: number): number {
  if (values.length === 0) return 0;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

// ============================================================
// BenchmarkDatasetEngine Class
// ============================================================

export class BenchmarkDatasetEngine {
  /**
   * Curate a benchmark dataset from sessions at the specified tier.
   *
   * When sessions exceed the tier size, the first `tier` sessions
   * (sorted chronologically) are selected. This ensures deterministic
   * behavior for replay compatibility.
   *
   * @param sessions  Array of RealitySession instances
   * @param tier      Benchmark tier (100, 250, 500, or 1000)
   * @returns BenchmarkDatasetReport
   */
  curateDataset(sessions: RealitySession[], tier: BenchmarkTier): BenchmarkDatasetReport {
    // Sort chronologically for deterministic selection
    const sorted = [...sessions].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );

    // Slice to tier size
    const dataset = sorted.slice(0, tier);

    // Validate integrity
    const integrity = this.validateIntegrity(dataset);

    // Compute statistics
    const statistics = this.computeStatistics(dataset);

    return {
      tier,
      benchmarkId: `BM-${tier}-${computeSnapshotHash(dataset)}`,
      createdAt: new Date().toISOString(),
      snapshotHash: computeSnapshotHash(dataset),
      integrity,
      statistics,
    };
  }

  /**
   * Validate benchmark dataset integrity.
   */
  private validateIntegrity(sessions: RealitySession[]): BenchmarkIntegrityReport {
    const issues: string[] = [];
    const seenIds = new Set<string>();
    let duplicateSessionIds = 0;
    let missingReviewCount = 0;
    let invalidDateCount = 0;

    for (const s of sessions) {
      if (!s) continue;

      // Duplicate check
      if (seenIds.has(s.id)) {
        duplicateSessionIds++;
        issues.push(`Duplicate session ID: ${s.id}`);
      }
      seenIds.add(s.id);

      // Missing review
      if (!s.sessionReview) {
        missingReviewCount++;
        issues.push(`Session ${s.id} has no session review`);
      }

      // Date validity
      if (isNaN(s.createdAt.getTime()) || isNaN(s.updatedAt.getTime())) {
        invalidDateCount++;
        issues.push(`Session ${s.id} has invalid dates`);
      }
    }

    const valid = duplicateSessionIds === 0 && invalidDateCount === 0;

    return {
      valid,
      totalSessions: sessions.length,
      duplicateSessionIds,
      missingReviewCount,
      invalidDateCount,
      issues,
    };
  }

  /**
   * Compute benchmark dataset statistics.
   */
  private computeStatistics(sessions: RealitySession[]): BenchmarkStatistics {
    const count = sessions.length;
    const completed = sessions.filter((s) => s.status === 'COMPLETED');
    const completedCount = completed.length;

    const adherenceScores = sessions
      .map((s) => s.sessionReview?.processAdherenceScore)
      .filter((s): s is number => s != null);

    const totalAdherence = adherenceScores.reduce((s, v) => s + v, 0);
    const avgAdherence = adherenceScores.length > 0
      ? totalAdherence / adherenceScores.length
      : 0;

    const outcomeCounts: Record<string, number> = {};
    for (const s of sessions) {
      if (s.sessionReview?.outcome) {
        outcomeCounts[s.sessionReview.outcome] =
          (outcomeCounts[s.sessionReview.outcome] ?? 0) + 1;
      }
    }

    return {
      totalSessions: count,
      completedCount,
      completionRate: count > 0
        ? Math.round((completedCount / count) * 10000) / 100
        : 0,
      averageAdherenceScore: Math.round(avgAdherence * 100) / 100,
      medianAdherenceScore: Math.round(median(adherenceScores) * 100) / 100,
      adherenceStdDev: Math.round(stdDev(adherenceScores, avgAdherence) * 100) / 100,
      outcomeDistribution: outcomeCounts,
    };
  }
}
