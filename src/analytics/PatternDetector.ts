// ============================================================
// src/analytics/PatternDetector.ts
//
// WR-1.3 Deliverable 2: PatternDetector.
//
// Identifies recurring workflow breakdown patterns and
// recurring strengths by consuming WR-1.2 analytics outputs.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles empty/missing data gracefully
//   3. Deterministic — same input always same patterns
//   4. No recommendations — observations only, never trade advice
//   5. Consumes analytics outputs only (WR-1.2)
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import { SessionOutcomeAnalytics } from './SessionOutcomeAnalytics';
import { ProcessAdherenceAnalytics } from './ProcessAdherenceAnalytics';
import { ValidationFailureAnalytics } from './ValidationFailureAnalytics';
import { WaitingDisciplineAnalytics } from './WaitingDisciplineAnalytics';
import { EntryQualityAnalytics } from './EntryQualityAnalytics';
import { AdherenceOutcomeCorrelation } from './AdherenceOutcomeCorrelation';
import { WorkflowMetrics } from './WorkflowMetrics';
import { InsightTrendAnalyzer } from './InsightTrendAnalyzer';

// ============================================================
// Types
// ============================================================

export type PatternType = 'BREAKDOWN' | 'STRENGTH';
export type PatternCategory =
  | 'PHASE_DROP_OFF'
  | 'VALIDATION_BOTTLENECK'
  | 'WAITING_DISCIPLINE'
  | 'ENTRY_QUALITY'
  | 'ADHERENCE_CONSISTENCY'
  | 'OUTCOME_PATTERN';

export interface DetectedPattern {
  id: string;
  type: PatternType;
  category: PatternCategory;
  title: string;
  description: string;
  /** Number of sessions exhibiting this pattern. */
  frequency: number;
  /** Percentage of analyzed sessions exhibiting this pattern. */
  percentage: number;
  /** Measurable evidence items backing this observation. */
  evidence: string[];
}

// ============================================================
// Constants
// ============================================================

/** Threshold below which a phase drop-off is considered a pattern. */
const DROP_OFF_THRESHOLD_PCT = 25;

/** Threshold above which a validation rule failure rate is a bottleneck pattern. */
const BOTTLENECK_FAILURE_THRESHOLD = 30;

/** Threshold below which waiting discipline is a breakdown pattern. */
const WAITING_DISCIPLINE_THRESHOLD = 50;

/** Threshold above which entry confirmation rate is a strength. */
const ENTRY_CONFIRMATION_STRENGTH_THRESHOLD = 75;

/** Threshold below which entry confirmation rate is a breakdown. */
const ENTRY_CONFIRMATION_BREAKDOWN_THRESHOLD = 40;

/** Threshold above which phase adherence is a strength. */
const ADHERENCE_STRENGTH_THRESHOLD = 80;

/** Threshold below which phase adherence is a breakdown. */
const ADHERENCE_BREAKDOWN_THRESHOLD = 50;

/** Threshold above which abandonment rate is a breakdown pattern. */
const ABANDONMENT_THRESHOLD = 20;

/** Threshold above which completion rate is a strength pattern. */
const COMPLETION_STRENGTH_THRESHOLD = 70;

/** Minimum sessions required to detect a pattern. */
const MIN_SESSION_THRESHOLD = 3;

// ============================================================
// ID Generator
// ============================================================

let patternCounter = 0;

function nextId(category: PatternCategory): string {
  patternCounter++;
  return `PATTERN-${category}-${patternCounter}`;
}

function resetCounter(): void {
  patternCounter = 0;
}

// ============================================================
// PatternDetector Class
// ============================================================

export class PatternDetector {
  private readonly trendAnalyzer: InsightTrendAnalyzer;

  constructor() {
    this.trendAnalyzer = new InsightTrendAnalyzer();
  }

  /**
   * Detect recurring workflow patterns from a collection of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns Array of DetectedPattern, breakdowns first then strengths
   */
  detect(sessions: RealitySession[]): DetectedPattern[] {
    resetCounter();

    if (sessions.length < MIN_SESSION_THRESHOLD) {
      return [];
    }

    const patterns: DetectedPattern[] = [];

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

    // ══════════════════════════════════════════════════════════
    // PHASE_DROP_OFF Patterns
    // ══════════════════════════════════════════════════════════

    for (const dropOff of outcomeReport.dropOffByPhase) {
      if (dropOff.percentage >= DROP_OFF_THRESHOLD_PCT && dropOff.count >= 2) {
        patterns.push({
          id: nextId('PHASE_DROP_OFF'),
          type: 'BREAKDOWN',
          category: 'PHASE_DROP_OFF',
          title: `${dropOff.phase} Phase Drop-Off`,
          description: `${dropOff.count} session${dropOff.count !== 1 ? 's' : ''} terminated in the ${dropOff.phase} phase, representing ${dropOff.percentage}% of incomplete sessions.`,
          frequency: dropOff.count,
          percentage: dropOff.percentage,
          evidence: [
            `${dropOff.count} session${dropOff.count !== 1 ? 's' : ''} dropped off at ${dropOff.phase}`,
            `${dropOff.percentage}% of incomplete sessions terminate at this phase`,
          ],
        });
      }
    }

    // ══════════════════════════════════════════════════════════
    // VALIDATION_BOTTLENECK Patterns
    // ══════════════════════════════════════════════════════════

    for (const bottleneck of validationReport.bottlenecks) {
      patterns.push({
        id: nextId('VALIDATION_BOTTLENECK'),
        type: 'BREAKDOWN',
        category: 'VALIDATION_BOTTLENECK',
        title: `Bottleneck: ${bottleneck.ruleId}`,
        description: `${bottleneck.ruleId} (${bottleneck.description}) has a ${bottleneck.failureRate}% failure rate with ${bottleneck.failureCount} occurrence${bottleneck.failureCount !== 1 ? 's' : ''}.`,
        frequency: bottleneck.failureCount,
        percentage: bottleneck.failureRate,
        evidence: [
          `${bottleneck.ruleId} failure rate: ${bottleneck.failureRate}%`,
          `${bottleneck.failureCount} occurrence${bottleneck.failureCount !== 1 ? 's' : ''} detected`,
        ],
      });
    }

    // ══════════════════════════════════════════════════════════
    // WAITING_DISCIPLINE Patterns
    // ══════════════════════════════════════════════════════════

    if (waitingReport.sessionsWithWaiting >= 2) {
      // Breakdown: premature exits above threshold
      if (waitingReport.prematureExits > 0) {
        const prematurePct = Math.round(
          (waitingReport.prematureExits / waitingReport.sessionsWithWaiting) * 100,
        );
        if (prematurePct >= WAITING_DISCIPLINE_THRESHOLD) {
          patterns.push({
            id: nextId('WAITING_DISCIPLINE'),
            type: 'BREAKDOWN',
            category: 'WAITING_DISCIPLINE',
            title: 'Premature Waiting Exits',
            description: `${waitingReport.prematureExits} premature exit${waitingReport.prematureExits !== 1 ? 's' : ''} from waiting phase (${prematurePct}% of waiting sessions).`,
            frequency: waitingReport.prematureExits,
            percentage: prematurePct,
            evidence: [
              `${waitingReport.prematureExits} sessions left waiting without KPOI contact`,
              `${prematurePct}% premature exit rate`,
            ],
          });
        }
      }

      // Strength: high KPOI arrival rate
      if (waitingReport.kpoiArrivalRate >= WAITING_DISCIPLINE_THRESHOLD) {
        patterns.push({
          id: nextId('WAITING_DISCIPLINE'),
          type: 'STRENGTH',
          category: 'WAITING_DISCIPLINE',
          title: 'Consistent KPOI Arrival',
          description: `${waitingReport.sessionsThatWaitedUntilKpoi} out of ${waitingReport.sessionsWithWaiting} sessions reached KPOI contact (${waitingReport.kpoiArrivalRate}% arrival rate).`,
          frequency: waitingReport.sessionsThatWaitedUntilKpoi,
          percentage: waitingReport.kpoiArrivalRate,
          evidence: [
            `${waitingReport.kpoiArrivalRate}% KPOI arrival rate`,
            `${waitingReport.sessionsThatWaitedUntilKpoi} sessions reached KPOI contact`,
          ],
        });
      }
    }

    // ══════════════════════════════════════════════════════════
    // ENTRY_QUALITY Patterns
    // ══════════════════════════════════════════════════════════

    if (entryReport.sessionsReachedExecution >= 2) {
      // Strength: high confirmation rate
      if (entryReport.confirmationRate >= ENTRY_CONFIRMATION_STRENGTH_THRESHOLD) {
        patterns.push({
          id: nextId('ENTRY_QUALITY'),
          type: 'STRENGTH',
          category: 'ENTRY_QUALITY',
          title: 'Strong Entry Confirmation',
          description: `${entryReport.confirmedEntries} out of ${entryReport.sessionsWithEntry} entries confirmed (${entryReport.confirmationRate}% confirmation rate).`,
          frequency: entryReport.confirmedEntries,
          percentage: entryReport.confirmationRate,
          evidence: [
            `${entryReport.confirmationRate}% entry confirmation rate`,
            `${entryReport.confirmedEntries} confirmed entries`,
          ],
        });
      }

      // Breakdown: low confirmation rate
      if (
        entryReport.confirmationRate < ENTRY_CONFIRMATION_BREAKDOWN_THRESHOLD &&
        entryReport.sessionsWithEntry >= 2
      ) {
        patterns.push({
          id: nextId('ENTRY_QUALITY'),
          type: 'BREAKDOWN',
          category: 'ENTRY_QUALITY',
          title: 'Low Entry Confirmation',
          description: `Only ${entryReport.confirmedEntries} out of ${entryReport.sessionsWithEntry} entry sequences were confirmed (${entryReport.confirmationRate}% confirmation rate).`,
          frequency: entryReport.sessionsWithEntry - entryReport.confirmedEntries,
          percentage: 100 - entryReport.confirmationRate,
          evidence: [
            `${entryReport.confirmationRate}% confirmation rate`,
            `${entryReport.sessionsWithEntry - entryReport.confirmedEntries} unconfirmed entries`,
          ],
        });
      }
    }

    // ══════════════════════════════════════════════════════════
    // ADHERENCE_CONSISTENCY Patterns
    // ══════════════════════════════════════════════════════════

    for (const phase of adherenceReport.phaseAdherence) {
      if (phase.sessionsReached >= 2) {
        // Strength: high adherence
        if (phase.adherenceRate >= ADHERENCE_STRENGTH_THRESHOLD) {
          patterns.push({
            id: nextId('ADHERENCE_CONSISTENCY'),
            type: 'STRENGTH',
            category: 'ADHERENCE_CONSISTENCY',
            title: `Strong ${phase.phase} Adherence`,
            description: `${phase.phase} phase has ${phase.adherenceRate}% adherence rate (${phase.sessionsCompleted}/${phase.sessionsReached} sessions completed).`,
            frequency: phase.sessionsCompleted,
            percentage: phase.adherenceRate,
            evidence: [
              `${phase.phase} adherence rate: ${phase.adherenceRate}%`,
              `${phase.sessionsCompleted}/${phase.sessionsReached} sessions completed this phase`,
            ],
          });
        }

        // Breakdown: low adherence
        if (phase.adherenceRate < ADHERENCE_BREAKDOWN_THRESHOLD) {
          patterns.push({
            id: nextId('ADHERENCE_CONSISTENCY'),
            type: 'BREAKDOWN',
            category: 'ADHERENCE_CONSISTENCY',
            title: `Weak ${phase.phase} Adherence`,
            description: `${phase.phase} phase has only ${phase.adherenceRate}% adherence rate (${phase.sessionsCompleted}/${phase.sessionsReached} sessions completed).`,
            frequency: phase.sessionsReached - phase.sessionsCompleted,
            percentage: 100 - phase.adherenceRate,
            evidence: [
              `${phase.phase} adherence rate: ${phase.adherenceRate}%`,
              `${phase.sessionsReached - phase.sessionsCompleted} sessions did not complete this phase`,
            ],
          });
        }
      }
    }

    // ══════════════════════════════════════════════════════════
    // OUTCOME_PATTERN Patterns
    // ══════════════════════════════════════════════════════════

    // Breakdown: high abandonment rate
    if (
      outcomeReport.totalSessions >= 3 &&
      outcomeReport.abandonedSessions > 0
    ) {
      const abandonPct = Math.round(
        (outcomeReport.abandonedSessions / outcomeReport.totalSessions) * 100,
      );
      if (abandonPct >= ABANDONMENT_THRESHOLD) {
        patterns.push({
          id: nextId('OUTCOME_PATTERN'),
          type: 'BREAKDOWN',
          category: 'OUTCOME_PATTERN',
          title: 'Elevated Abandonment Rate',
          description: `${outcomeReport.abandonedSessions} session${outcomeReport.abandonedSessions !== 1 ? 's' : ''} abandoned (${abandonPct}% of total).`,
          frequency: outcomeReport.abandonedSessions,
          percentage: abandonPct,
          evidence: [
            `${abandonPct}% abandonment rate`,
            `${outcomeReport.abandonedSessions} abandoned sessions`,
          ],
        });
      }
    }

    // Strength: high completion rate
    if (outcomeReport.totalSessions >= 3) {
      if (outcomeReport.completionRate >= COMPLETION_STRENGTH_THRESHOLD) {
        patterns.push({
          id: nextId('OUTCOME_PATTERN'),
          type: 'STRENGTH',
          category: 'OUTCOME_PATTERN',
          title: 'Strong Session Completion',
          description: `${outcomeReport.completedSessions} out of ${outcomeReport.totalSessions} sessions completed (${outcomeReport.completionRate}% completion rate).`,
          frequency: outcomeReport.completedSessions,
          percentage: outcomeReport.completionRate,
          evidence: [
            `${outcomeReport.completionRate}% session completion rate`,
            `${outcomeReport.completedSessions} completed sessions`,
          ],
        });
      }
    }

    // Low-adherence outcome correlation (breakdown)
    const lowAdherenceOutcomes = correlationReport.outcomeScoreCorrelation.filter(
      (e) => e.averageAdherenceScore < 50,
    );
    if (lowAdherenceOutcomes.length > 0) {
      const worstOutcome = lowAdherenceOutcomes.reduce((worst, e) =>
        e.averageAdherenceScore < worst.averageAdherenceScore ? e : worst,
      );
      patterns.push({
        id: nextId('OUTCOME_PATTERN'),
        type: 'BREAKDOWN',
        category: 'OUTCOME_PATTERN',
        title: `Low Adherence Associated with "${worstOutcome.outcome}"`,
        description: `Sessions with outcome "${worstOutcome.outcome}" average ${worstOutcome.averageAdherenceScore}% adherence score (${worstOutcome.count} session${worstOutcome.count !== 1 ? 's' : ''}).`,
        frequency: worstOutcome.count,
        percentage: worstOutcome.averageAdherenceScore,
        evidence: [
          `Average adherence for "${worstOutcome.outcome}": ${worstOutcome.averageAdherenceScore}%`,
          `${worstOutcome.count} session${worstOutcome.count !== 1 ? 's' : ''} with this outcome`,
        ],
      });
    }

    // ── Sort: breakdowns first, then strengths ──
    patterns.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'BREAKDOWN' ? -1 : 1;
      return b.percentage - a.percentage;
    });

    return patterns;
  }
}
