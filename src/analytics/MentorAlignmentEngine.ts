// ============================================================
// src/analytics/MentorAlignmentEngine.ts
//
// WR-1.4 Deliverable 3: MentorAlignmentEngine.
//
// Measures fidelity to the certified mentor process across
// five workflow phases. Scoring is based on workflow completion
// quality, validator compliance, waiting discipline, entry
// discipline, and review completeness — not profitability.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles empty/missing data gracefully
//   3. Deterministic — same input always same output
//   4. Process fidelity only — no trade outcomes or PnL
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import { SessionPhase } from '../domain/reality-types';
import { ProcessAdherenceAnalytics } from './ProcessAdherenceAnalytics';
import { WaitingDisciplineAnalytics } from './WaitingDisciplineAnalytics';
import { EntryQualityAnalytics } from './EntryQualityAnalytics';

// ============================================================
// Types
// ============================================================

export interface MentorAlignmentReport {
  /** Overall alignment score (0–100). */
  score: number;

  /** Planning phase alignment (0–100). */
  planningAlignment: number;
  /** Waiting phase alignment (0–100). */
  waitingAlignment: number;
  /** Execution phase alignment (0–100). */
  executionAlignment: number;
  /** Management phase alignment (0–100). */
  managementAlignment: number;
  /** Review phase alignment (0–100). */
  reviewAlignment: number;
}

// ============================================================
// MentorAlignmentEngine Class
// ============================================================

export class MentorAlignmentEngine {
  /**
   * Compute mentor process alignment from a collection of sessions.
   *
   * Each phase score (0–100) measures how faithfully sessions
   * followed the certified process for that phase.
   *
   * @param sessions  Array of RealitySession instances
   * @returns MentorAlignmentReport
   */
  compute(sessions: RealitySession[]): MentorAlignmentReport {
    if (sessions.length === 0) {
      return {
        score: 0,
        planningAlignment: 0,
        waitingAlignment: 0,
        executionAlignment: 0,
        managementAlignment: 0,
        reviewAlignment: 0,
      };
    }

    // ── Planning Alignment ──
    // Based on phase adherence rate and component completion for PLANNING phase.
    const adherenceAnalytics = new ProcessAdherenceAnalytics();
    const adherenceReport = adherenceAnalytics.computeReport(sessions);

    const planningPhase = adherenceReport.phaseAdherence.find(
      (p) => p.phase === SessionPhase.PLANNING,
    );
    const planningComponentAdherence = adherenceReport.componentAdherence
      .filter((c) => c.phase === SessionPhase.PLANNING);

    const planningPhaseRate = planningPhase?.adherenceRate ?? 0;
    const planningComponentRate = planningComponentAdherence.length > 0
      ? Math.round(
          planningComponentAdherence.reduce((sum, c) => sum + c.adherenceRate, 0) /
            planningComponentAdherence.length,
        )
      : 0;

    const planningAlignment = Math.round(
      (planningPhaseRate + planningComponentRate) / 2,
    );

    // ── Waiting Alignment ──
    // Based on KPOI arrival rate and premature exit rate.
    const waitingAnalytics = new WaitingDisciplineAnalytics();
    const waitingReport = waitingAnalytics.computeReport(sessions);

    const kpoiScore = waitingReport.kpoiArrivalRate;
    const prematureExitPenalty = waitingReport.sessionsWithWaiting > 0
      ? Math.round((waitingReport.prematureExits / waitingReport.sessionsWithWaiting) * 100)
      : 0;
    const waitingAlignment = waitingReport.sessionsWithWaiting > 0
      ? Math.round((kpoiScore + (100 - prematureExitPenalty)) / 2)
      : 50; // Neutral if no waiting data

    // ── Execution Alignment ──
    // Based on entry rate and confirmation rate.
    const entryAnalytics = new EntryQualityAnalytics();
    const entryReport = entryAnalytics.computeReport(sessions);

    const executionAlignment = entryReport.sessionsReachedExecution > 0
      ? Math.round((entryReport.entryRate + entryReport.confirmationRate) / 2)
      : 50; // Neutral if no execution data

    // ── Management Alignment ──
    // Based on trade management decision completion and exit record completion.
    const sessionsWithManagement = sessions.filter(
      (s) => s.entrySequence?.entryConfirmed,
    ).length;
    const sessionsWithTradeMgmt = sessions.filter(
      (s) => s.tradeManagement !== null,
    ).length;
    const sessionsWithExit = sessions.filter(
      (s) => s.exitRecord !== null,
    ).length;

    const mgmtAdherence = sessionsWithManagement > 0
      ? Math.round((sessionsWithTradeMgmt / sessionsWithManagement) * 100)
      : 50;
    const exitAdherence = sessionsWithTradeMgmt > 0
      ? Math.round((sessionsWithExit / sessionsWithTradeMgmt) * 100)
      : 50;

    const managementAlignment = Math.round((mgmtAdherence + exitAdherence) / 2);

    // ── Review Alignment ──
    // Based on session review completion.
    const completedSessions = sessions.filter((s) => s.completedAt !== null).length;
    const reviewedSessions = sessions.filter(
      (s) => s.sessionReview !== null,
    ).length;

    const reviewAlignment = completedSessions > 0
      ? Math.round((reviewedSessions / completedSessions) * 100)
      : (sessions.length > 0 ? 0 : 50);

    // ── Overall Score ──
    const score = Math.round(
      (planningAlignment + waitingAlignment + executionAlignment + managementAlignment + reviewAlignment) / 5,
    );

    return {
      score,
      planningAlignment,
      waitingAlignment,
      executionAlignment,
      managementAlignment,
      reviewAlignment,
    };
  }
}
