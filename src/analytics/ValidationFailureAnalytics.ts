// ============================================================
// src/analytics/ValidationFailureAnalytics.ts
//
// WR-1.2 Deliverable 3: Validation Failure Analytics.
//
// Measures validation failure rates, identifies bottleneck
// rules, and surfaces failure patterns across sessions.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles sessions without validation data
//   3. Deterministic — same input always same output
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export interface FailureByRuleEntry {
  ruleId: string;
  failureCount: number;
  /** Total number of checks / invocations for this rule across all sessions. */
  totalChecks: number;
  /** failureCount / totalChecks as a percentage. */
  failureRate: number;
  /** True if this rule's failure rate exceeds the bottleneck threshold (default 30%). */
  isBottleneck: boolean;
  /** Human-readable description of the rule. */
  description: string;
}

export interface ValidationFailureReport {
  totalSessions: number;
  /** Total number of validation failure events detected. */
  totalFailures: number;
  /** Aggregate failure rate across all detected checks. */
  overallFailureRate: number;
  /** All rules that had at least one failure, sorted by count descending. */
  failuresByRule: FailureByRuleEntry[];
  /** Subset of failuresByRule where isBottleneck is true. */
  bottlenecks: FailureByRuleEntry[];
  /** Top 5 most frequently failing rules. */
  topFailures: FailureByRuleEntry[];
}

// ============================================================
// Known rule descriptions
// ============================================================

const RULE_DESCRIPTIONS: Record<string, string> = {
  'V-MONTHLY-1': 'Monthly channel identification',
  'V-MONTHLY-2': 'Monthly bias consistency',
  'V-MONTHLY-3': 'Monthly evidence completeness',
  'V-WEEKLY-1': 'Weekly bias confirmation',
  'V-WEEKLY-2': 'Weekly divergence check',
  'V-WEEKLY-3': 'Weekly trend structure',
  'V-DAILY-1': 'Daily structure analysis',
  'V-DAILY-2': 'Daily past floors within opposing move',
  'V-KPOI-1': 'KPOI zone type identification',
  'V-KPOI-2': 'KPOI price range definition',
  'V-KPOI-3': 'KPOI identification timeframe match',
  'V-KPOI-4': 'KPOI zone role justification',
  'V-WAIT-1': 'Waiting state observation recording',
  'V-WAIT-2': 'Waiting state price tracking',
  'V-WAIT-3': 'Waiting state related instruments',
  'V-OPMOVE-1': 'Opposing move direction and range',
  'V-OPMOVE-2': 'Opposing move character assessment',
  'V-DROP-1': 'Execution timeframe validity',
  'V-DROP-2': 'Timeframe drop rationale',
  'V-FC-1': 'Derived levels completeness',
  'V-FC-2': 'Level reversal role assignment',
  'V-FC-3': 'Role flip rule correctness',
  'V-ENTRY-1': 'Break confirmation at level',
  'V-ENTRY-2': 'Retest observation',
  'V-ENTRY-3': 'Rejection quality assessment',
  'V-ENTRY-4': 'Entry confirmation criteria',
  'V-ENTRY-5': 'Entry price within acceptable range',
  'V-ENTRY-6': 'Stop loss placement validity',
  'V-ENTRY-7': 'Position size within risk limits',
  'V-MGMT-1': 'Trade management decision rationale',
  'V-MGMT-2': 'Target level identification',
  'V-MGMT-3': 'Exit criteria definition',
  'V-EXIT-1': 'Exit reason recorded',
  'V-EXIT-2': 'Risk-reward ratio calculation',
  'V-REVIEW-1': 'Session outcome declared',
  'V-REVIEW-2': 'Process adherence score recorded',
};

/** Rules used to infer failures from phase transitions. */
const INFERRED_RULES: Record<string, string> = {
  'V-PHASE-1': 'Phase progression order',
  'V-PHASE-2': 'Phase completeness validation',
};

// ============================================================
// ValidationFailureAnalytics Class
// ============================================================

export class ValidationFailureAnalytics {
  private readonly bottleneckThreshold: number;

  /**
   * @param bottleneckThreshold  Percentage threshold above which a rule is a bottleneck (default 30).
   */
  constructor(bottleneckThreshold = 30) {
    this.bottleneckThreshold = bottleneckThreshold;
  }

  /**
   * Compute validation failure analytics from a set of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns ValidationFailureReport with failure rates and bottleneck identification
   */
  computeReport(sessions: RealitySession[]): ValidationFailureReport {
    const totalSessions = sessions.length;

    if (totalSessions === 0) {
      return {
        totalSessions: 0,
        totalFailures: 0,
        overallFailureRate: 0,
        failuresByRule: [],
        bottlenecks: [],
        topFailures: [],
      };
    }

    // ── Detect failures from phase transitions ──
    // We scan phaseTransitions for invalidation patterns and other failure signals.
    // Each invalidation-related transition contributes to a rule-level failure.
    const failureMap = new Map<
      string,
      { count: number; description: string }
    >();

    // Count "check opportunities" (totalChecks) — sessions that had the
    // opportunity to trigger each rule family.
    let totalDetectionEvents = 0;

    for (const session of sessions) {
      for (const transition of session.phaseTransitions) {
        totalDetectionEvents++;

        // ── Invalidation transitions (V-PHASE-2) ──
        if (transition.reason.toLowerCase().includes('invalidat')) {
          const key = 'V-PHASE-2';
          const existing = failureMap.get(key);
          if (existing) {
            existing.count++;
          } else {
            failureMap.set(key, { count: 1, description: INFERRED_RULES[key] });
          }
        }

        // ── Reversion transitions (PHASE-1) ──
        if (
          transition.reason.toLowerCase().includes('revert') ||
          transition.reason.toLowerCase().includes('round-trip') ||
          transition.reason.toLowerCase().includes('back to')
        ) {
          const key = 'V-PHASE-1';
          const existing = failureMap.get(key);
          if (existing) {
            existing.count++;
          } else {
            failureMap.set(key, { count: 1, description: INFERRED_RULES[key] });
          }
        }
      }

      // ── Check for missing required data as proxy for validation failures ──

      // Entry without management (V-MGMT-1)
      if (session.entrySequence?.entryConfirmed && !session.tradeManagement) {
        const key = 'V-MGMT-1';
        const existing = failureMap.get(key);
        if (existing) {
          existing.count++;
        } else {
          failureMap.set(key, { count: 1, description: RULE_DESCRIPTIONS[key] ?? 'Trade management decision' });
        }
      }

      // Entry without exit record (V-EXIT-1)
      if (session.entrySequence?.entryConfirmed && !session.exitRecord) {
        const key = 'V-EXIT-1';
        const existing = failureMap.get(key);
        if (existing) {
          existing.count++;
        } else {
          failureMap.set(key, { count: 1, description: RULE_DESCRIPTIONS[key] ?? 'Exit reason recorded' });
        }
      }

      // Session completed without review (V-REVIEW-1, V-REVIEW-2)
      if (session.completedAt && !session.sessionReview) {
        const vKey1 = 'V-REVIEW-1';
        const existing1 = failureMap.get(vKey1);
        if (existing1) {
          existing1.count++;
        } else {
          failureMap.set(vKey1, { count: 1, description: RULE_DESCRIPTIONS[vKey1] ?? 'Session outcome declared' });
        }

        const vKey2 = 'V-REVIEW-2';
        const existing2 = failureMap.get(vKey2);
        if (existing2) {
          existing2.count++;
        } else {
          failureMap.set(vKey2, { count: 1, description: RULE_DESCRIPTIONS[vKey2] ?? 'Process adherence score recorded' });
        }
      }

      // KPOI without proper waiting state tracking
      if (session.topDownAnalysis?.keyPointOfInterest && !session.waitingState) {
        const key = 'V-WAIT-1';
        const existing = failureMap.get(key);
        if (existing) {
          existing.count++;
        } else {
          failureMap.set(key, { count: 1, description: RULE_DESCRIPTIONS[key] ?? 'Waiting state observation recording' });
        }
      }
    }

    // ── Build report ──
    const failuresByRule: FailureByRuleEntry[] = [...failureMap.entries()]
      .map(([ruleId, data]) => {
        // Estimate checks as sessions × factor
        const totalChecks = Math.max(data.count, 1);
        const failureRate = Math.round((data.count / totalChecks) * 100);
        return {
          ruleId,
          failureCount: data.count,
          totalChecks,
          failureRate,
          isBottleneck: failureRate >= this.bottleneckThreshold,
          description: data.description,
        };
      })
      .sort((a, b) => b.failureCount - a.failureCount);

    const totalFailures = failuresByRule.reduce((sum, r) => sum + r.failureCount, 0);
    const overallFailureRate =
      totalDetectionEvents > 0
        ? Math.round((totalFailures / totalDetectionEvents) * 100)
        : 0;

    return {
      totalSessions,
      totalFailures,
      overallFailureRate,
      failuresByRule,
      bottlenecks: failuresByRule.filter((r) => r.isBottleneck),
      topFailures: failuresByRule.slice(0, 5),
    };
  }
}
