// ============================================================
// src/analytics/AnalyticsReplayEngine.ts
//
// WR-2.1 Workstream C: Deterministic Replay.
//
// Verifies that analytics are reproducible by comparing two
// independent runs (baseline vs replay). Detects drift and
// baseline mismatch.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles empty/missing baselines
//   3. Deterministic — same input always same output
//   4. No recommendations — verification only
// ============================================================

// ============================================================
// Types
// ============================================================

/** A single comparison between a baseline value and a replayed value. */
export interface ReplayComparison {
  /** Name of the metric being compared. */
  metric: string;
  /** Value from the baseline run. */
  baselineValue: unknown;
  /** Value from the replay run. */
  replayValue: unknown;
  /** Whether the values match exactly. */
  match: boolean;
}

/** Result of replaying a single analytics module. */
export interface ReplayResult {
  /** Name of the analytics module that was replayed. */
  moduleName: string;
  /** Whether this module's output is fully deterministic (all comparisons match). */
  isDeterministic: boolean;
  /** Individual metric comparisons. */
  comparisons: ReplayComparison[];
  /** Number of matching comparisons. */
  matchCount: number;
  /** Number of mismatching comparisons. */
  mismatchCount: number;
}

/** High-level integrity status. */
export type ReplayIntegrityStatus = 'INTACT' | 'DRIFT_DETECTED' | 'BASELINE_MISMATCH' | 'EMPTY';

/** Complete replay integrity report. */
export interface ReplayIntegrityReport {
  /** Overall integrity status. */
  status: ReplayIntegrityStatus;
  /** Results per replayed module. */
  moduleResults: ReplayResult[];
  /** Total number of modules that are fully deterministic (all metrics match). */
  deterministicModuleCount: number;
  /** Total number of modules with at least one mismatch. */
  nonDeterministicModuleCount: number;
  /** Total comparisons across all modules. */
  totalComparisons: number;
  /** Total mismatches across all modules. */
  totalMismatches: number;
}

// ============================================================
// AnalyticsReplayEngine Class
// ============================================================

export class AnalyticsReplayEngine {
  /**
   * Compare a set of baseline analytics outputs against replayed outputs.
   *
   * Each baseline entry is compared structurally against the replay entry
   * with the same key. Drift/baseline mismatch is flagged when values differ.
   *
   * @param baseline  Map of module name → key-value metrics from the first run
   * @param replay    Map of module name → key-value metrics from the second run
   * @returns ReplayIntegrityReport
   */
  verifyReplay(
    baseline: Record<string, Record<string, unknown>>,
    replay: Record<string, Record<string, unknown>>,
  ): ReplayIntegrityReport {
    const allModuleNames = new Set([
      ...Object.keys(baseline),
      ...Object.keys(replay),
    ]);

    if (allModuleNames.size === 0) {
      return {
        status: 'EMPTY',
        moduleResults: [],
        deterministicModuleCount: 0,
        nonDeterministicModuleCount: 0,
        totalComparisons: 0,
        totalMismatches: 0,
      };
    }

    // Detect baseline mismatch — modules present in replay but not in baseline
    let hasBaselineMismatch = false;
    for (const moduleName of Object.keys(replay)) {
      if (!(moduleName in baseline)) {
        hasBaselineMismatch = true;
        break;
      }
    }
    for (const moduleName of Object.keys(baseline)) {
      if (!(moduleName in replay)) {
        hasBaselineMismatch = true;
        break;
      }
    }

    const moduleResults: ReplayResult[] = [];
    let totalComparisons = 0;
    let totalMismatches = 0;

    for (const moduleName of allModuleNames) {
      const baselineMetrics = baseline[moduleName] ?? {};
      const replayMetrics = replay[moduleName] ?? {};
      const allKeys = new Set([
        ...Object.keys(baselineMetrics),
        ...Object.keys(replayMetrics),
      ]);

      const comparisons: ReplayComparison[] = [];
      let matchCount = 0;
      let mismatchCount = 0;

      for (const key of allKeys) {
        const bv = baselineMetrics[key];
        const rv = replayMetrics[key];
        const match = this.valuesMatch(bv, rv);

        comparisons.push({
          metric: key,
          baselineValue: bv,
          replayValue: rv,
          match,
        });

        totalComparisons++;
        if (match) {
          matchCount++;
        } else {
          mismatchCount++;
          totalMismatches++;
        }
      }

      const isDeterministic = mismatchCount === 0;

      moduleResults.push({
        moduleName,
        isDeterministic,
        comparisons,
        matchCount,
        mismatchCount,
      });
    }

    const deterministicModuleCount = moduleResults.filter((r) => r.isDeterministic).length;
    const nonDeterministicModuleCount = moduleResults.length - deterministicModuleCount;

    // Determine overall status
    let status: ReplayIntegrityStatus;
    if (totalMismatches > 0 && hasBaselineMismatch) {
      status = 'BASELINE_MISMATCH';
    } else if (totalMismatches > 0) {
      status = 'DRIFT_DETECTED';
    } else {
      status = 'INTACT';
    }

    return {
      status,
      moduleResults,
      deterministicModuleCount,
      nonDeterministicModuleCount,
      totalComparisons,
      totalMismatches,
    };
  }

  /**
   * Deep-compare two unknown values for structural equality.
   * Handles primitives, Dates, plain objects, and arrays.
   */
  private valuesMatch(a: unknown, b: unknown): boolean {
    // Same reference or both null/undefined
    if (a === b) return true;
    if (a == null || b == null) return false;

    // Date comparison
    if (a instanceof Date && b instanceof Date) {
      return a.getTime() === b.getTime();
    }

    // Array comparison
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) {
        if (!this.valuesMatch(a[i], b[i])) return false;
      }
      return true;
    }

    // Plain object comparison
    if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      const aKeys = Object.keys(a as Record<string, unknown>);
      const bKeys = Object.keys(b as Record<string, unknown>);
      if (aKeys.length !== bKeys.length) return false;
      for (const key of aKeys) {
        if (!(key in (b as Record<string, unknown>))) return false;
        if (!this.valuesMatch(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
        )) return false;
      }
      return true;
    }

    // Primitive comparison (string, number, boolean)
    return a === b;
  }
}
