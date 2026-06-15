// ============================================================
// src/analytics/PlatformMaturityEngine.ts
//
// WR-4.0 Workstream F: Platform Maturity Engine.
//
// Produces a research-grade maturity score across six
// dimensions: Workflow Fidelity, Validation Quality, Evidence
// Coverage, Insight Reliability, Practitioner Consistency,
// Population Health.
//
// DESIGN RULES:
//   1. Evidence-backed
//   2. Deterministic
//   3. Read-only
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export type MaturityTier = 'Emerging' | 'Developing' | 'Established' | 'Mature' | 'Research Grade';

export interface DimensionScore {
  name: string;
  score: number;
  maxScore: number;
  percentage: number;
  detail: string;
}

export interface MaturityReport {
  dimensions: DimensionScore[];
  overallScore: number;
  overallMaxScore: number;
  overallPercentage: number;
  maturityTier: MaturityTier;
}

// ============================================================
// PlatformMaturityEngine
// ============================================================

export class PlatformMaturityEngine {
  /**
   * Compute a research-grade maturity score.
   *
   * @param sessions  All sessions in the platform
   * @returns MaturityReport
   */
  computeReport(sessions: RealitySession[]): MaturityReport {
    const dimensions: DimensionScore[] = [];

    // 1. Workflow Fidelity — how well sessions follow the workflow
    {
      const completed = sessions.filter((s) => s.status === 'COMPLETED' || s.sessionStatus === 'COMPLETED').length;
      const rate = sessions.length > 0
        ? Math.round((completed / sessions.length) * 10_000) / 100
        : 0;
      dimensions.push(this.buildDimension('Workflow Fidelity', rate, 100,
        rate >= 70 ? 'High completion rate indicates strong workflow fidelity'
          : rate >= 40 ? 'Moderate completion rate — room for workflow improvement'
          : 'Low completion rate — workflow adoption is emerging'));
    }

    // 2. Validation Quality — invalidation rate
    {
      const invalidated = sessions.filter(
        (s) => s.validationState === 'INVALIDATED',
      ).length;
      const validRate = sessions.length > 0
        ? Math.round(((sessions.length - invalidated) / sessions.length) * 10_000) / 100
        : 0;
      dimensions.push(this.buildDimension('Validation Quality', validRate, 100,
        validRate >= 80 ? 'Low invalidation rate — validation quality is strong'
          : validRate >= 50 ? 'Moderate validation quality — some invalidations detected'
          : 'High invalidation rate — validation quality needs attention'));
    }

    // 3. Evidence Coverage — sessions with scores
    {
      const withScores = sessions.filter((s) => s.score != null).length;
      const rate = sessions.length > 0
        ? Math.round((withScores / sessions.length) * 10_000) / 100
        : 0;
      dimensions.push(this.buildDimension('Evidence Coverage', rate, 100,
        rate >= 80 ? 'Most sessions have evidence data — strong coverage'
          : rate >= 50 ? 'Partial evidence coverage — some sessions lack data'
          : 'Limited evidence coverage — many sessions missing data'));
    }

    // 4. Insight Reliability — sessions with validation state
    {
      const withValidation = sessions.filter((s) => s.validationState != null).length;
      const rate = sessions.length > 0
        ? Math.round((withValidation / sessions.length) * 10_000) / 100
        : 0;
      dimensions.push(this.buildDimension('Insight Reliability', rate, 100,
        rate >= 80 ? 'Most sessions have validation state — insights are reliable'
          : rate >= 50 ? 'Partial insight reliability — some sessions lack validation'
          : 'Limited insight reliability — few sessions validated'));
    }

    // 5. Practitioner Consistency — sessions of practitioners with multiple sessions
    {
      const traderSessionCount = new Map<string, number>();
      for (const s of sessions) {
        const pid = s.traderId ?? s.sessionId;
        traderSessionCount.set(pid, (traderSessionCount.get(pid) ?? 0) + 1);
      }
      const repeatPractitioners = [...traderSessionCount.values()].filter((c) => c >= 3).length;
      const uniqueTraders = traderSessionCount.size;
      const rate = uniqueTraders > 0
        ? Math.round((repeatPractitioners / uniqueTraders) * 10_000) / 100
        : 0;
      dimensions.push(this.buildDimension('Practitioner Consistency', rate, 100,
        rate >= 70 ? 'High practitioner consistency — many return users'
          : rate >= 40 ? 'Moderate practitioner consistency — some return users'
          : 'Low practitioner consistency — few repeat practitioners'));
    }

    // 6. Population Health — overall health index
    {
      const completed = sessions.filter((s) => s.status === 'COMPLETED' || s.sessionStatus === 'COMPLETED').length;
      const invalidated = sessions.filter((s) => s.validationState === 'INVALIDATED').length;
      const withScores = sessions.filter((s) => s.score != null).length;

      const completionScore = sessions.length > 0 ? completed / sessions.length : 0;
      const validationScore = sessions.length > 0 ? (sessions.length - invalidated) / sessions.length : 0;
      const evidenceScore = sessions.length > 0 ? withScores / sessions.length : 0;

      const healthIndex = Math.round(((completionScore + validationScore + evidenceScore) / 3) * 10_000) / 100;
      dimensions.push(this.buildDimension('Population Health', healthIndex, 100,
        healthIndex >= 70 ? 'Population health is strong across all indicators'
          : healthIndex >= 40 ? 'Population health is moderate — some areas need attention'
          : 'Population health is low — foundational improvements needed'));
    }

    // Overall
    const overallScore = dimensions.reduce((s, d) => s + d.score, 0);
    const overallMaxScore = dimensions.length * 100;
    const overallPercentage = overallMaxScore > 0
      ? Math.round((overallScore / overallMaxScore) * 10_000) / 100
      : 0;

    const maturityTier = this.classifyTier(overallPercentage);

    return {
      dimensions,
      overallScore,
      overallMaxScore,
      overallPercentage,
      maturityTier,
    };
  }

  // ---- Internal helpers ----

  private buildDimension(name: string, percentage: number, maxScore: number, detail: string): DimensionScore {
    const capped = Math.max(0, Math.min(100, percentage));
    const score = Math.round((capped / 100) * maxScore);
    return { name, score, maxScore, percentage: capped, detail };
  }

  private classifyTier(percentage: number): MaturityTier {
    if (percentage >= 90) return 'Research Grade';
    if (percentage >= 70) return 'Mature';
    if (percentage >= 50) return 'Established';
    if (percentage >= 25) return 'Developing';
    return 'Emerging';
  }
}
