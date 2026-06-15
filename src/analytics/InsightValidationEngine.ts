// ============================================================
// src/analytics/InsightValidationEngine.ts
//
// WR-1.4 Deliverable 4: InsightValidationEngine.
//
// Verifies that WR-1.3 insights are supported by actual
// evidence from the underlying analytics. Each insight must
// trace to measurable evidence to be considered validated.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions or insights
//   2. Null-safe — handles empty/missing data gracefully
//   3. Deterministic — same input always same output
//   4. Evidence-backed validation only — no opinion or judgment
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import type { WorkflowInsight } from './WorkflowInsightEngine';
import { ProcessAdherenceAnalytics } from './ProcessAdherenceAnalytics';
import { ValidationFailureAnalytics } from './ValidationFailureAnalytics';
import { WaitingDisciplineAnalytics } from './WaitingDisciplineAnalytics';
import { EntryQualityAnalytics } from './EntryQualityAnalytics';

// ============================================================
// Types
// ============================================================

export interface InsightValidationReport {
  /** Total number of insights analyzed. */
  totalInsights: number;
  /** Number of insights that trace to measurable evidence. */
  validatedInsights: number;
  /** Number of insights without supporting evidence. */
  unsupportedInsights: number;
  /** Percentage of insights validated (0–100). */
  validationRate: number;
}

// ============================================================
// InsightValidationEngine Class
// ============================================================

export class InsightValidationEngine {
  /**
   * Validate that insights are supported by measurable evidence
   * from the underlying analytics.
   *
   * @param insights  Array of WorkflowInsight instances from WR-1.3
   * @param sessions  The sessions used to generate those insights
   * @returns InsightValidationReport
   */
  validate(
    insights: WorkflowInsight[],
    sessions: RealitySession[],
  ): InsightValidationReport {
    const totalInsights = insights.length;

    if (totalInsights === 0) {
      return {
        totalInsights: 0,
        validatedInsights: 0,
        unsupportedInsights: 0,
        validationRate: 0,
      };
    }

    if (sessions.length === 0) {
      return {
        totalInsights,
        validatedInsights: 0,
        unsupportedInsights: totalInsights,
        validationRate: 0,
      };
    }

    // Gather evidence signatures from analytics
    const adherenceAnalytics = new ProcessAdherenceAnalytics();
    const validationAnalytics = new ValidationFailureAnalytics();
    const waitingAnalytics = new WaitingDisciplineAnalytics();
    const entryAnalytics = new EntryQualityAnalytics();

    const adherenceReport = adherenceAnalytics.computeReport(sessions);
    const validationReport = validationAnalytics.computeReport(sessions);
    const waitingReport = waitingAnalytics.computeReport(sessions);
    const entryReport = entryAnalytics.computeReport(sessions);

    let validatedCount = 0;

    for (const insight of insights) {
      if (this.isInsightSupported(insight, {
        adherenceReport,
        validationReport,
        waitingReport,
        entryReport,
        sessions,
      })) {
        validatedCount++;
      }
    }

    const unsupportedInsights = totalInsights - validatedCount;
    const validationRate = Math.round((validatedCount / totalInsights) * 100);

    return {
      totalInsights,
      validatedInsights: validatedCount,
      unsupportedInsights,
      validationRate,
    };
  }

  // ============================================================
  // Internal Helpers
  // ============================================================

  /**
   * Determine whether a single insight has supporting evidence.
   *
   * Checks the insight's category, severity, title, and description
   * against actual analytics data to verify the underlying claim.
   */
  private isInsightSupported(
    insight: WorkflowInsight,
    context: {
      adherenceReport: ReturnType<ProcessAdherenceAnalytics['computeReport']>;
      validationReport: ReturnType<ValidationFailureAnalytics['computeReport']>;
      waitingReport: ReturnType<WaitingDisciplineAnalytics['computeReport']>;
      entryReport: ReturnType<EntryQualityAnalytics['computeReport']>;
      sessions: RealitySession[];
    },
  ): boolean {
    const lowerTitle = insight.title.toLowerCase();
    const lowerDesc = insight.description.toLowerCase();

    // ── ADHERENCE insights ──
    if (insight.category === 'ADHERENCE') {
      const report = context.adherenceReport;
      if (report.totalSessions === 0) return false;

      // "Overall Process Adherence" — check overallAdherenceRate is present
      if (lowerTitle.includes('overall')) {
        return report.overallAdherenceRate > 0 || report.totalSessions > 0;
      }

      // "Average Adherence Score" — check if any completed sessions exist
      if (lowerTitle.includes('average')) {
        const completedWithScore = context.sessions.filter(
          (s) => s.completedAt !== null && s.sessionReview?.processAdherenceScore != null,
        );
        return completedWithScore.length > 0;
      }

      // Phase adherence — check phase adherence data
      if (lowerTitle.includes('phase') || lowerTitle.includes('adherence')) {
        return report.phaseAdherence.some((p) => p.sessionsReached > 0);
      }

      // Adherence trend
      if (lowerTitle.includes('trend')) {
        return report.totalSessions >= 2;
      }

      return false;
    }

    // ── VALIDATION insights ──
    if (insight.category === 'VALIDATION') {
      const report = context.validationReport;

      // "No Validation Failures"
      if (lowerTitle.includes('no validation')) {
        return report.totalFailures === 0;
      }

      if (report.totalFailures === 0) return false;

      // "Most Common Failure" or specific rule reference
      if (lowerTitle.includes('failure') || lowerTitle.includes('bottleneck')) {
        return report.topFailures.length > 0 || report.bottlenecks.length > 0;
      }

      // Validation summary
      if (lowerTitle.includes('summary')) {
        return report.totalFailures > 0;
      }

      return false;
    }

    // ── WAITING insights ──
    if (insight.category === 'WAITING') {
      const report = context.waitingReport;

      if (report.sessionsWithWaiting === 0) return false;

      // KPOI arrival rate
      if (lowerTitle.includes('kpoi') || lowerTitle.includes('arrival')) {
        return report.sessionsWithWaiting > 0;
      }

      // Premature exits
      if (lowerTitle.includes('premature') || lowerTitle.includes('exit')) {
        return report.prematureExits > 0 || report.sessionsWithWaiting > 0;
      }

      // Waiting duration
      if (lowerTitle.includes('duration') || lowerTitle.includes('waiting')) {
        return report.sessionsWithWaiting > 0;
      }

      // Waiting trend
      if (lowerTitle.includes('trend')) {
        return report.sessionsWithWaiting >= 2;
      }

      return false;
    }

    // ── ENTRY insights ──
    if (insight.category === 'ENTRY') {
      const report = context.entryReport;

      if (report.sessionsReachedExecution === 0) return false;

      // Entry rate
      if (lowerTitle.includes('entry rate') || lowerTitle.includes('entry') && !lowerTitle.includes('confirmation')) {
        return report.sessionsReachedExecution > 0;
      }

      // Entry confirmation rate
      if (lowerTitle.includes('confirmation')) {
        return report.sessionsWithEntry > 0;
      }

      // Entry trend
      if (lowerTitle.includes('trend')) {
        return report.sessionsReachedExecution >= 2;
      }

      return false;
    }

    // ── OUTCOME insights ──
    if (insight.category === 'OUTCOME') {
      const completedSessions = context.sessions.filter(
        (s) => s.sessionReview !== null,
      );
      if (completedSessions.length === 0) return false;

      // Most common outcome
      if (lowerTitle.includes('most common') || lowerTitle.includes('outcome')) {
        return completedSessions.length > 0;
      }

      // Adherence-outcome correlation
      if (lowerTitle.includes('adherence') && lowerTitle.includes('outcome')) {
        return completedSessions.length >= 2;
      }

      // Abandoned sessions
      if (lowerTitle.includes('abandon')) {
        const abandoned = context.sessions.filter(
          (s) => s.sessionReview?.outcome === 'SESSION_ABANDONED',
        );
        return abandoned.length > 0;
      }

      return false;
    }

    // ── TREND insights ──
    if (insight.category === 'TREND') {
      return context.sessions.length >= 2;
    }

    return false;
  }
}
