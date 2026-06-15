// ============================================================
// src/analytics/CoachingInsightGenerator.ts
//
// WR-1.3 Deliverable 4: CoachingInsightGenerator.
//
// Converts WR-1.2 analytics findings into process-oriented
// coaching statements. Non-prescriptive, evidence-backed, and
// workflow-compliant — never tells the user what to do.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles empty/missing data gracefully
//   3. Deterministic — same input always same coaching
//   4. No recommendations — coaching observations only
//   5. No trade advice — process focus only
//   6. No prescriptive language — never "you should / must / need to"
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import { SessionOutcomeAnalytics } from './SessionOutcomeAnalytics';
import { ProcessAdherenceAnalytics } from './ProcessAdherenceAnalytics';
import { ValidationFailureAnalytics } from './ValidationFailureAnalytics';
import { WaitingDisciplineAnalytics } from './WaitingDisciplineAnalytics';
import { EntryQualityAnalytics } from './EntryQualityAnalytics';
import { AdherenceOutcomeCorrelation } from './AdherenceOutcomeCorrelation';
import { WorkflowMetrics } from './WorkflowMetrics';
import { InsightTrendAnalyzer, type TrendResult } from './InsightTrendAnalyzer';
import type { DetectedPattern } from './PatternDetector';
import type { WorkflowInsight, InsightCategory, InsightSeverity } from './WorkflowInsightEngine';

// ============================================================
// Types
// ============================================================

export interface CoachingStatement {
  id: string;
  category: InsightCategory;
  severity: InsightSeverity;
  title: string;
  description: string;
  /** The analytics source that produced this observation. */
  source: string;
  /** Specific measurable values backing this statement. */
  evidence: string[];
}

// ============================================================
// Constants
// ============================================================

const COACHING_THRESHOLDS = {
  adherenceLow: 50,
  adherenceNeedsAttention: 70,
  abandonmentElevated: 15,
  validationWarning: 25,
  waitingKpoiTarget: 60,
  entryConfirmationTarget: 60,
  completionBelowTarget: 60,
};

// ============================================================
// ID Generator
// ============================================================

let coachingCounter = 0;

function nextId(): string {
  coachingCounter++;
  return `COACHING-${coachingCounter}`;
}

function resetCounter(): void {
  coachingCounter = 0;
}

// ============================================================
// CoachingInsightGenerator Class
// ============================================================

export class CoachingInsightGenerator {
  private readonly trendAnalyzer: InsightTrendAnalyzer;

  constructor() {
    this.trendAnalyzer = new InsightTrendAnalyzer();
  }

  /**
   * Generate process-oriented coaching statements from a
   * collection of sessions and optional pattern detector output.
   *
   * @param sessions  Array of RealitySession instances
   * @param patterns  Optional pre-detected patterns from PatternDetector
   * @returns Array of CoachingStatement
   */
  generate(
    sessions: RealitySession[],
    patterns: DetectedPattern[] = [],
  ): CoachingStatement[] {
    resetCounter();

    if (sessions.length === 0) {
      return [];
    }

    const statements: CoachingStatement[] = [];

    // ── Gather analytics ──
    const outcomeAnalytics = new SessionOutcomeAnalytics();
    const adherenceAnalytics = new ProcessAdherenceAnalytics();
    const validationAnalytics = new ValidationFailureAnalytics();
    const waitingAnalytics = new WaitingDisciplineAnalytics();
    const entryAnalytics = new EntryQualityAnalytics();
    const correlationAnalytics = new AdherenceOutcomeCorrelation();
    const metricsAnalytics = new WorkflowMetrics();

    const outcomeReport = outcomeAnalytics.computeReport(sessions);
    const adherenceReport = adherenceAnalytics.computeReport(sessions);
    const validationReport = validationAnalytics.computeReport(sessions);
    const waitingReport = waitingAnalytics.computeReport(sessions);
    const entryReport = entryAnalytics.computeReport(sessions);
    const correlationReport = correlationAnalytics.computeReport(sessions);
    const metricsReport = metricsAnalytics.computeMetrics(sessions);

    const trends = this.trendAnalyzer.analyzeAll(sessions);

    // ══════════════════════════════════════════════════════════
    // Adherence-Based Coaching
    // ══════════════════════════════════════════════════════════

    if (adherenceReport.totalSessions >= 2) {
      // Overall adherence observation
      if (adherenceReport.overallAdherenceRate < COACHING_THRESHOLDS.adherenceLow) {
        statements.push({
          id: nextId(),
          category: 'ADHERENCE',
          severity: 'WARNING',
          title: 'Overall Adherence Below Threshold',
          description: `Overall process adherence rate is ${adherenceReport.overallAdherenceRate}% across ${adherenceReport.totalSessions} sessions.`,
          source: 'ProcessAdherenceAnalytics.overallAdherenceRate',
          evidence: [
            `Overall adherence rate: ${adherenceReport.overallAdherenceRate}%`,
            `Sessions analyzed: ${adherenceReport.totalSessions}`,
          ],
        });
      } else if (adherenceReport.overallAdherenceRate < COACHING_THRESHOLDS.adherenceNeedsAttention) {
        statements.push({
          id: nextId(),
          category: 'ADHERENCE',
          severity: 'NOTICE',
          title: 'Moderate Adherence Rate',
          description: `Overall process adherence is ${adherenceReport.overallAdherenceRate}% across ${adherenceReport.totalSessions} sessions.`,
          source: 'ProcessAdherenceAnalytics.overallAdherenceRate',
          evidence: [
            `Overall adherence rate: ${adherenceReport.overallAdherenceRate}%`,
            `Sessions analyzed: ${adherenceReport.totalSessions}`,
          ],
        });
      }

      // Phase-by-phase coaching
      for (const phase of adherenceReport.phaseAdherence) {
        if (phase.sessionsReached < 2) continue;

        if (phase.adherenceRate < COACHING_THRESHOLDS.adherenceLow) {
          statements.push({
            id: nextId(),
            category: 'ADHERENCE',
            severity: 'WARNING',
            title: `${phase.phase} Phase Completion`,
            description: `${phase.sessionsCompleted} out of ${phase.sessionsReached} sessions completed the ${phase.phase} phase (${phase.adherenceRate}% completion rate).`,
            source: 'ProcessAdherenceAnalytics.phaseAdherence',
            evidence: [
              `${phase.phase} completion rate: ${phase.adherenceRate}%`,
              `${phase.sessionsCompleted}/${phase.sessionsReached} sessions completed`,
            ],
          });
        }
      }
    }

    // ══════════════════════════════════════════════════════════
    // Validation-Based Coaching
    // ══════════════════════════════════════════════════════════

    if (validationReport.totalFailures > 0 && validationReport.overallFailureRate > 0) {
      if (validationReport.overallFailureRate >= COACHING_THRESHOLDS.validationWarning) {
        statements.push({
          id: nextId(),
          category: 'VALIDATION',
          severity: 'NOTICE',
          title: 'Validation Failure Rate',
          description: `${validationReport.totalFailures} total validation failure${validationReport.totalFailures !== 1 ? 's' : ''} detected with an overall failure rate of ${validationReport.overallFailureRate}% across ${validationReport.uniqueFailedRules} rule${validationReport.uniqueFailedRules !== 1 ? 's' : ''}.`,
          source: 'ValidationFailureAnalytics.overallFailureRate',
          evidence: [
            `Failure rate: ${validationReport.overallFailureRate}%`,
            `Total failures: ${validationReport.totalFailures}`,
            `Rules affected: ${validationReport.uniqueFailedRules}`,
          ],
        });
      }

      // Top failure coaching
      const topFailure = validationReport.topFailures[0];
      if (topFailure && topFailure.failureCount >= 2) {
        statements.push({
          id: nextId(),
          category: 'VALIDATION',
          severity: topFailure.isBottleneck ? 'WARNING' : 'NOTICE',
          title: `Frequent Failure: ${topFailure.ruleId}`,
          description: `${topFailure.ruleId} (${topFailure.description}) accounts for ${topFailure.failureCount} failure${topFailure.failureCount !== 1 ? 's' : ''} at a ${topFailure.failureRate}% failure rate.`,
          source: 'ValidationFailureAnalytics.topFailures',
          evidence: [
            `${topFailure.ruleId} failures: ${topFailure.failureCount}`,
            `${topFailure.ruleId} failure rate: ${topFailure.failureRate}%`,
          ],
        });
      }
    }

    // ══════════════════════════════════════════════════════════
    // Waiting Discipline Coaching
    // ══════════════════════════════════════════════════════════

    if (waitingReport.sessionsWithWaiting >= 2) {
      if (waitingReport.kpoiArrivalRate < COACHING_THRESHOLDS.waitingKpoiTarget) {
        statements.push({
          id: nextId(),
          category: 'WAITING',
          severity: 'NOTICE',
          title: 'KPOI Arrival Below Target',
          description: `${waitingReport.sessionsThatWaitedUntilKpoi} out of ${waitingReport.sessionsWithWaiting} sessions reached KPOI contact (${waitingReport.kpoiArrivalRate}% arrival rate).`,
          source: 'WaitingDisciplineAnalytics.kpoiArrivalRate',
          evidence: [
            `KPOI arrival rate: ${waitingReport.kpoiArrivalRate}%`,
            `${waitingReport.sessionsThatWaitedUntilKpoi} sessions reached KPOI`,
          ],
        });
      }

      if (waitingReport.prematureExits > 0) {
        const exitPct = Math.round(
          (waitingReport.prematureExits / waitingReport.sessionsWithWaiting) * 100,
        );
        statements.push({
          id: nextId(),
          category: 'WAITING',
          severity: exitPct > 30 ? 'WARNING' : 'NOTICE',
          title: 'Premature Waiting Phase Exits',
          description: `${waitingReport.prematureExits} session${waitingReport.prematureExits !== 1 ? 's' : ''} exited the waiting phase before reaching KPOI contact (${exitPct}% of waiting sessions).`,
          source: 'WaitingDisciplineAnalytics.prematureExits',
          evidence: [
            `Premature exits: ${waitingReport.prematureExits}`,
            `Premature exit rate: ${exitPct}%`,
          ],
        });
      }
    }

    // ══════════════════════════════════════════════════════════
    // Entry Quality Coaching
    // ══════════════════════════════════════════════════════════

    if (entryReport.sessionsWithEntry >= 2) {
      if (entryReport.confirmationRate < COACHING_THRESHOLDS.entryConfirmationTarget) {
        statements.push({
          id: nextId(),
          category: 'ENTRY',
          severity: 'NOTICE',
          title: 'Entry Confirmation Below Target',
          description: `${entryReport.confirmedEntries} out of ${entryReport.sessionsWithEntry} entry sequences confirmed (${entryReport.confirmationRate}% confirmation rate).`,
          source: 'EntryQualityAnalytics.confirmationRate',
          evidence: [
            `Confirmation rate: ${entryReport.confirmationRate}%`,
            `${entryReport.confirmedEntries} confirmed / ${entryReport.sessionsWithEntry} total`,
          ],
        });
      }
    }

    // ══════════════════════════════════════════════════════════
    // Outcome-Based Coaching
    // ══════════════════════════════════════════════════════════

    if (outcomeReport.totalSessions >= 3) {
      if (outcomeReport.completionRate < COACHING_THRESHOLDS.completionBelowTarget) {
        statements.push({
          id: nextId(),
          category: 'OUTCOME',
          severity: 'NOTICE',
          title: 'Session Completion Rate',
          description: `${outcomeReport.completedSessions} out of ${outcomeReport.totalSessions} sessions completed (${outcomeReport.completionRate}% completion rate).`,
          source: 'SessionOutcomeAnalytics.completionRate',
          evidence: [
            `Completion rate: ${outcomeReport.completionRate}%`,
            `${outcomeReport.completedSessions}/${outcomeReport.totalSessions} completed`,
          ],
        });
      }

      // Abandonment pattern
      if (outcomeReport.abandonedSessions >= 2) {
        const abandonPct = Math.round(
          (outcomeReport.abandonedSessions / outcomeReport.totalSessions) * 100,
        );
        if (abandonPct >= COACHING_THRESHOLDS.abandonmentElevated) {
          statements.push({
            id: nextId(),
            category: 'OUTCOME',
            severity: 'WARNING',
            title: 'Elevated Session Abandonment',
            description: `${outcomeReport.abandonedSessions} session${outcomeReport.abandonedSessions !== 1 ? 's' : ''} recorded as abandoned (${abandonPct}% of all sessions).`,
            source: 'SessionOutcomeAnalytics.abandonedSessions',
            evidence: [
              `Abandoned sessions: ${outcomeReport.abandonedSessions}`,
              `Abandonment rate: ${abandonPct}%`,
            ],
          });
        }
      }
    }

    // ══════════════════════════════════════════════════════════
    // Adherence-Outcome Correlation Coaching
    // ══════════════════════════════════════════════════════════

    if (correlationReport.outcomeScoreCorrelation.length >= 2) {
      // Compare outcomes by average adherence
      const sortedByScore = [...correlationReport.outcomeScoreCorrelation].sort(
        (a, b) => b.averageAdherenceScore - a.averageAdherenceScore,
      );

      const best = sortedByScore[0];
      const worst = sortedByScore[sortedByScore.length - 1];

      if (best && worst && best.outcome !== worst.outcome) {
        if (best.averageAdherenceScore - worst.averageAdherenceScore >= 30) {
          statements.push({
            id: nextId(),
            category: 'OUTCOME',
            severity: 'INFO',
            title: 'Adherence-Outcome Spread',
            description: `Sessions with outcome "${best.outcome}" average ${best.averageAdherenceScore}% adherence, while "${worst.outcome}" sessions average ${worst.averageAdherenceScore}% — a spread of ${best.averageAdherenceScore - worst.averageAdherenceScore} percentage points.`,
            source: 'AdherenceOutcomeCorrelation.outcomeScoreCorrelation',
            evidence: [
              `Best outcome: "${best.outcome}" at ${best.averageAdherenceScore}%`,
              `Lowest outcome: "${worst.outcome}" at ${worst.averageAdherenceScore}%`,
            ],
          });
        }
      }
    }

    // ══════════════════════════════════════════════════════════
    // Pattern-Based Coaching
    // ══════════════════════════════════════════════════════════

    for (const pattern of patterns) {
      if (pattern.type === 'BREAKDOWN') {
        statements.push({
          id: nextId(),
          category: patternCategoryToInsightCategory(pattern.category),
          severity: pattern.percentage >= 50 ? 'WARNING' : 'NOTICE',
          title: `Recurring: ${pattern.title}`,
          description: pattern.description,
          source: `PatternDetector.${pattern.category}`,
          evidence: pattern.evidence,
        });
      } else if (pattern.type === 'STRENGTH') {
        statements.push({
          id: nextId(),
          category: patternCategoryToInsightCategory(pattern.category),
          severity: 'INFO',
          title: `Observed Strength: ${pattern.title}`,
          description: pattern.description,
          source: `PatternDetector.${pattern.category}`,
          evidence: pattern.evidence,
        });
      }
    }

    // ══════════════════════════════════════════════════════════
    // Trend-Based Coaching
    // ══════════════════════════════════════════════════════════

    for (const trend of trends) {
      if (trend.direction === 'declining' && Math.abs(trend.changePercent) >= 10) {
        const metricLabel = trend.metric.charAt(0).toUpperCase() + trend.metric.slice(1);
        statements.push({
          id: nextId(),
          category: trendCategoryToInsightCategory(trend.metric),
          severity: 'WARNING',
          title: `${metricLabel} Declining Trend`,
          description: formatTrendCoaching(trend),
          source: 'InsightTrendAnalyzer.analyzeAll',
          evidence: [
            `${metricLabel} declined from ${trend.previousValue}% to ${trend.currentValue}%`,
            `Change: ${Math.abs(trend.changePercent)}%`,
          ],
        });
      }
    }

    // ── Sort by severity (WARNING first) ──
    statements.sort((a, b) => {
      const rank = { WARNING: 3, NOTICE: 2, INFO: 1 };
      return (rank[b.severity] ?? 0) - (rank[a.severity] ?? 0);
    });

    return statements;
  }
}

// ============================================================
// Helpers
// ============================================================

function formatTrendCoaching(trend: TrendResult): string {
  const metricLabel = trend.metric.charAt(0).toUpperCase() + trend.metric.slice(1);
  return `${metricLabel} has moved from ${trend.previousValue}% to ${trend.currentValue}% over the analysis period (${Math.abs(trend.changePercent)}% change).`;
}

function patternCategoryToInsightCategory(category: string): InsightCategory {
  switch (category) {
    case 'PHASE_DROP_OFF': return 'ADHERENCE';
    case 'VALIDATION_BOTTLENECK': return 'VALIDATION';
    case 'WAITING_DISCIPLINE': return 'WAITING';
    case 'ENTRY_QUALITY': return 'ENTRY';
    case 'ADHERENCE_CONSISTENCY': return 'ADHERENCE';
    case 'OUTCOME_PATTERN': return 'OUTCOME';
    default: return 'TREND';
  }
}

function trendCategoryToInsightCategory(metric: string): InsightCategory {
  switch (metric) {
    case 'adherence': return 'ADHERENCE';
    case 'validation': return 'VALIDATION';
    case 'waiting': return 'WAITING';
    case 'entry': return 'ENTRY';
    default: return 'TREND';
  }
}
