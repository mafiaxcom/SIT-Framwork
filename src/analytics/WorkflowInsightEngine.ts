// ============================================================
// src/analytics/WorkflowInsightEngine.ts
//
// WR-1.3 Deliverable 1: Workflow Insight Engine.
//
// Transforms WR-1.2 analytics outputs into structured,
// human-readable process-improvement insights.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles empty/missing data gracefully
//   3. Deterministic — same input always same insights
//   4. No recommendations — insights only, never trade advice
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import { SessionPhase } from '../domain/reality-types';
import { SessionOutcomeAnalytics } from './SessionOutcomeAnalytics';
import { ProcessAdherenceAnalytics } from './ProcessAdherenceAnalytics';
import { ValidationFailureAnalytics } from './ValidationFailureAnalytics';
import { WaitingDisciplineAnalytics } from './WaitingDisciplineAnalytics';
import { EntryQualityAnalytics } from './EntryQualityAnalytics';
import { AdherenceOutcomeCorrelation } from './AdherenceOutcomeCorrelation';
import { WorkflowMetrics } from './WorkflowMetrics';
import { InsightPrioritizer } from './InsightPrioritizer';
import { InsightTrendAnalyzer } from './InsightTrendAnalyzer';

// ============================================================
// Types
// ============================================================

export type InsightCategory = 'ADHERENCE' | 'VALIDATION' | 'WAITING' | 'ENTRY' | 'OUTCOME' | 'TREND';
export type InsightSeverity = 'INFO' | 'NOTICE' | 'WARNING';

export interface WorkflowInsight {
  id: string;
  category: InsightCategory;
  severity: InsightSeverity;
  title: string;
  description: string;
}

// ============================================================
// Helpers
// ============================================================

let insightCounter = 0;

function nextId(category: InsightCategory): string {
  insightCounter++;
  return `INSIGHT-${category}-${insightCounter}`;
}

function resetCounter(): void {
  insightCounter = 0;
}

// ============================================================
// WorkflowInsightEngine Class
// ============================================================

export class WorkflowInsightEngine {
  private readonly prioritizer: InsightPrioritizer;
  private readonly trendAnalyzer: InsightTrendAnalyzer;

  constructor() {
    this.prioritizer = new InsightPrioritizer();
    this.trendAnalyzer = new InsightTrendAnalyzer();
  }

  /**
   * Generate structured insights from a collection of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns Array of WorkflowInsight, prioritised by severity
   */
  generateInsights(sessions: RealitySession[]): WorkflowInsight[] {
    resetCounter();

    if (sessions.length === 0) {
      return [];
    }

    const insights: WorkflowInsight[] = [];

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

    // ── Trend data ──
    const trends = this.trendAnalyzer.analyzeAll(sessions);

    // ══════════════════════════════════════════════════════════
    // ADHERENCE Insights
    // ══════════════════════════════════════════════════════════

    // Overall adherence rate
    insights.push({
      id: nextId('ADHERENCE'),
      category: 'ADHERENCE',
      severity: 'INFO',
      title: 'Overall Process Adherence',
      description: `Overall adherence rate is ${adherenceReport.overallAdherenceRate}% across ${adherenceReport.totalSessions} sessions.`,
    });

    // Average adherence score
    if (metricsReport.averageAdherenceScore > 0) {
      insights.push({
        id: nextId('ADHERENCE'),
        category: 'ADHERENCE',
        severity: metricsReport.averageAdherenceScore >= 70 ? 'INFO' : 'NOTICE',
        title: 'Average Adherence Score',
        description: `Average adherence score is ${metricsReport.averageAdherenceScore}% across ${metricsReport.completedSessions} completed sessions.`,
      });
    }

    // Phase adherence rates
    for (const phase of adherenceReport.phaseAdherence) {
      const severity: InsightSeverity = phase.adherenceRate >= 80 ? 'INFO' : phase.adherenceRate >= 50 ? 'NOTICE' : 'WARNING';
      insights.push({
        id: nextId('ADHERENCE'),
        category: 'ADHERENCE',
        severity,
        title: `${phase.phase} Phase Adherence`,
        description: `${phase.phase} phase adherence rate is ${phase.adherenceRate}% (${phase.sessionsCompleted}/${phase.sessionsReached} sessions completed).`,
      });
    }

    // Adherence trend
    const adherenceTrend = trends.find((t) => t.metric === 'adherence');
    if (adherenceTrend && adherenceReport.totalSessions > 1) {
      const trendSeverity: InsightSeverity =
        adherenceTrend.direction === 'declining' ? 'WARNING' :
        adherenceTrend.direction === 'improving' ? 'NOTICE' : 'INFO';
      insights.push({
        id: nextId('ADHERENCE'),
        category: 'ADHERENCE',
        severity: trendSeverity,
        title: 'Adherence Trend',
        description: `Average adherence ${adherenceTrend.direction === 'improving' ? 'increased' : adherenceTrend.direction === 'declining' ? 'decreased' : 'remained stable'} from ${adherenceTrend.previousValue}% to ${adherenceTrend.currentValue}% (${adherenceTrend.direction === 'stable' ? 'change of ' + Math.abs(adherenceTrend.changePercent) + '%' : Math.abs(adherenceTrend.changePercent) + '% change'}).`,
      });
    }

    // ══════════════════════════════════════════════════════════
    // VALIDATION Insights
    // ══════════════════════════════════════════════════════════

    if (validationReport.totalFailures > 0) {
      // Most common failure rule
      const topFailure = validationReport.topFailures[0];
      if (topFailure) {
        insights.push({
          id: nextId('VALIDATION'),
          category: 'VALIDATION',
          severity: topFailure.failureCount > 5 ? 'WARNING' : 'NOTICE',
          title: `Most Common Failure: ${topFailure.ruleId}`,
          description: `${topFailure.ruleId} (${topFailure.description}) remains the most common failure with ${topFailure.failureCount} occurrence${topFailure.failureCount !== 1 ? 's' : ''}.`,
        });
      }

      // Total failures summary
      insights.push({
        id: nextId('VALIDATION'),
        category: 'VALIDATION',
        severity: validationReport.overallFailureRate > 30 ? 'WARNING' : 'NOTICE',
        title: 'Validation Failure Summary',
        description: `${validationReport.totalFailures} total validation failure${validationReport.totalFailures !== 1 ? 's' : ''} detected across ${validationReport.uniqueFailedRules} rule${validationReport.uniqueFailedRules !== 1 ? 's' : ''} with an overall failure rate of ${validationReport.overallFailureRate}%.`,
      });

      // Bottleneck rules
      if (validationReport.bottlenecks.length > 0) {
        const bottleneckNames = validationReport.bottlenecks.map((b) => b.ruleId).join(', ');
        insights.push({
          id: nextId('VALIDATION'),
          category: 'VALIDATION',
          severity: 'WARNING',
          title: 'Bottleneck Rules Detected',
          description: `${validationReport.bottlenecks.length} bottleneck rule${validationReport.bottlenecks.length !== 1 ? 's' : ''} identified: ${bottleneckNames}.`,
        });
      }
    } else {
      insights.push({
        id: nextId('VALIDATION'),
        category: 'VALIDATION',
        severity: 'INFO',
        title: 'No Validation Failures',
        description: 'No validation failures detected across all sessions.',
      });
    }

    // Validation trend
    const validationTrend = trends.find((t) => t.metric === 'validation');
    if (validationTrend && validationReport.totalFailures > 0) {
      const valSeverity: InsightSeverity =
        validationTrend.direction === 'declining' ? 'INFO' :
        validationTrend.direction === 'improving' ? 'NOTICE' : 'INFO';
      insights.push({
        id: nextId('VALIDATION'),
        category: 'VALIDATION',
        severity: valSeverity,
        title: 'Validation Failure Trend',
        description: `Validation failure rate has ${validationTrend.direction === 'improving' ? 'decreased' : validationTrend.direction === 'declining' ? 'increased' : 'remained stable'} from ${validationTrend.previousValue}% to ${validationTrend.currentValue}%.`,
      });
    }

    // ══════════════════════════════════════════════════════════
    // WAITING Insights
    // ══════════════════════════════════════════════════════════

    if (waitingReport.sessionsWithWaiting > 0) {
      insights.push({
        id: nextId('WAITING'),
        category: 'WAITING',
        severity: waitingReport.kpoiArrivalRate >= 70 ? 'INFO' : 'NOTICE',
        title: 'KPOI Arrival Rate',
        description: `${waitingReport.sessionsThatWaitedUntilKpoi} out of ${waitingReport.sessionsWithWaiting} sessions reached KPOI contact (${waitingReport.kpoiArrivalRate}% arrival rate).`,
      });
    }

    if (waitingReport.prematureExits > 0) {
      const exitPct = Math.round((waitingReport.prematureExits / waitingReport.sessionsWithWaiting) * 100);
      insights.push({
        id: nextId('WAITING'),
        category: 'WAITING',
        severity: exitPct > 30 ? 'WARNING' : 'NOTICE',
        title: 'Premature Waiting Exits',
        description: `${waitingReport.prematureExits} premature exit${waitingReport.prematureExits !== 1 ? 's' : ''} from waiting phase (${exitPct}% of waiting sessions).`,
      });
    }

    if (waitingReport.averageWaitingDurationMs > 0) {
      insights.push({
        id: nextId('WAITING'),
        category: 'WAITING',
        severity: 'INFO',
        title: 'Average Waiting Duration',
        description: `Average waiting duration is ${formatDuration(waitingReport.averageWaitingDurationMs)}. Median duration is ${formatDuration(waitingReport.medianWaitingDurationMs)}.`,
      });
    }

    // Waiting trend
    const waitingTrend = trends.find((t) => t.metric === 'waiting');
    if (waitingTrend && waitingReport.sessionsWithWaiting > 1) {
      const waitSeverity: InsightSeverity =
        waitingTrend.direction === 'improving' ? 'NOTICE' :
        waitingTrend.direction === 'declining' ? 'WARNING' : 'INFO';
      insights.push({
        id: nextId('WAITING'),
        category: 'WAITING',
        severity: waitSeverity,
        title: 'Waiting Discipline Trend',
        description: `Waiting phase compliance has ${waitingTrend.direction === 'improving' ? 'improved' : waitingTrend.direction === 'declining' ? 'declined' : 'remained stable'} over the analysis period.`,
      });
    }

    // ══════════════════════════════════════════════════════════
    // ENTRY Insights
    // ══════════════════════════════════════════════════════════

    if (entryReport.sessionsReachedExecution > 0) {
      insights.push({
        id: nextId('ENTRY'),
        category: 'ENTRY',
        severity: entryReport.entryRate >= 70 ? 'INFO' : 'NOTICE',
        title: 'Entry Rate',
        description: `${entryReport.sessionsWithEntry} out of ${entryReport.sessionsReachedExecution} execution sessions created an entry sequence (${entryReport.entryRate}% entry rate).`,
      });
    }

    if (entryReport.sessionsWithEntry > 0) {
      insights.push({
        id: nextId('ENTRY'),
        category: 'ENTRY',
        severity: entryReport.confirmationRate >= 70 ? 'INFO' : 'NOTICE',
        title: 'Entry Confirmation Rate',
        description: `Entry confirmation completion rate is ${entryReport.confirmationRate}% (${entryReport.confirmedEntries}/${entryReport.sessionsWithEntry} entries confirmed).`,
      });
    }

    // Entry trend
    const entryTrend = trends.find((t) => t.metric === 'entry');
    if (entryTrend && entryReport.sessionsReachedExecution > 1) {
      const entrySeverity: InsightSeverity =
        entryTrend.direction === 'improving' ? 'NOTICE' :
        entryTrend.direction === 'declining' ? 'WARNING' : 'INFO';
      insights.push({
        id: nextId('ENTRY'),
        category: 'ENTRY',
        severity: entrySeverity,
        title: 'Entry Trend',
        description: `Entry confirmation completion rate has ${entryTrend.direction === 'improving' ? 'improved' : entryTrend.direction === 'declining' ? 'declined' : 'remained stable'} over the analysis period.`,
      });
    }

    // ══════════════════════════════════════════════════════════
    // OUTCOME Insights
    // ══════════════════════════════════════════════════════════

    if (outcomeReport.outcomeDistribution.length > 0) {
      const topOutcome = outcomeReport.outcomeDistribution[0];
      insights.push({
        id: nextId('OUTCOME'),
        category: 'OUTCOME',
        severity: 'INFO',
        title: 'Most Common Outcome',
        description: `The most common session outcome is "${topOutcome.outcome}" (${topOutcome.count} sessions, ${topOutcome.percentage}% of outcomes).`,
      });
    }

    // High-adherence outcome correlation
    if (correlationReport.outcomeScoreCorrelation.length > 0) {
      const highAdherenceOutcomes = correlationReport.outcomeScoreCorrelation.filter(
        (e) => e.averageAdherenceScore >= 70,
      );
      if (highAdherenceOutcomes.length > 0) {
        insights.push({
          id: nextId('OUTCOME'),
          category: 'OUTCOME',
          severity: 'NOTICE',
          title: 'High-Adherence Session Outcomes',
          description: `High-adherence sessions (score >= 70%) are associated with ${highAdherenceOutcomes.length} outcome type${highAdherenceOutcomes.length !== 1 ? 's' : ''}, averaging ${Math.round(highAdherenceOutcomes.reduce((s, e) => s + e.averageAdherenceScore, 0) / highAdherenceOutcomes.length)}% adherence.`,
        });
      }

      const lowAdherenceOutcomes = correlationReport.outcomeScoreCorrelation.filter(
        (e) => e.averageAdherenceScore < 50,
      );
      if (lowAdherenceOutcomes.length > 0) {
        insights.push({
          id: nextId('OUTCOME'),
          category: 'OUTCOME',
          severity: 'WARNING',
          title: 'Low-Adherence Session Outcomes',
          description: `${lowAdherenceOutcomes.length} outcome type${lowAdherenceOutcomes.length !== 1 ? 's' : ''} ${lowAdherenceOutcomes.length !== 1 ? 'are' : 'is'} associated with below-50% adherence scores.`,
        });
      }
    }

    if (outcomeReport.abandonedSessions > 0) {
      const abandonPct = Math.round((outcomeReport.abandonedSessions / outcomeReport.totalSessions) * 100);
      insights.push({
        id: nextId('OUTCOME'),
        category: 'OUTCOME',
        severity: abandonPct > 20 ? 'WARNING' : abandonPct > 10 ? 'NOTICE' : 'INFO',
        title: 'Abandoned Sessions',
        description: `${outcomeReport.abandonedSessions} session${outcomeReport.abandonedSessions !== 1 ? 's' : ''} abandoned (${abandonPct}% of total).`,
      });
    }

    // ══════════════════════════════════════════════════════════
    // TREND Insights
    // ══════════════════════════════════════════════════════════

    for (const trend of trends) {
      const trendCategory: InsightCategory = 'TREND';
      const trendSeverity: InsightSeverity =
        trend.direction === 'stable' ? 'INFO' :
        trend.direction === 'improving' ? 'NOTICE' : 'WARNING';

      const metricLabel = trend.metric.charAt(0).toUpperCase() + trend.metric.slice(1);
      insights.push({
        id: nextId('TREND'),
        category: trendCategory,
        severity: trendSeverity,
        title: `${metricLabel} Trend`,
        description: formatTrendDescription(trend),
      });
    }

    // ── Prioritize and return ──
    return this.prioritizer.prioritize(insights);
  }
}

// ============================================================
// Formatting Helpers
// ============================================================

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

function formatTrendDescription(trend: { metric: string; direction: string; previousValue: number; currentValue: number; changePercent: number }): string {
  const dir =
    trend.direction === 'improving' ? 'improved' :
    trend.direction === 'declining' ? 'declined' :
    'remained stable';

  if (trend.direction === 'stable') {
    return `Process adherence has remained stable for the analysis period (${trend.currentValue}%).`;
  }

  return `Process adherence has ${dir} from ${trend.previousValue}% to ${trend.currentValue}% (${Math.abs(trend.changePercent)}% change).`;
}
