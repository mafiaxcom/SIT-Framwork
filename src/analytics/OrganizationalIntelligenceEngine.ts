// ============================================================
// src/analytics/OrganizationalIntelligenceEngine.ts
//
// WR-6.0 Workstream C: Organizational Intelligence Engine.
//
// Measures intelligence maturity across 6 dimensions:
// evidence quality, insight quality, research quality,
// memory quality, integrity quality, and adoption quality.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. Evidence-backed
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export type IntelligenceDimension =
  | 'evidence_quality'
  | 'insight_quality'
  | 'research_quality'
  | 'memory_quality'
  | 'integrity_quality'
  | 'adoption_quality';

export interface DimensionIntelligenceScore {
  dimension: IntelligenceDimension;
  label: string;
  /** Score from 0 to 1. */
  score: number;
  /** Maximum possible score. */
  maxScore: number;
  /** Percentage of max. */
  percentage: number;
  /** Context about what contributed to this score. */
  detail: string;
}

export type IntelligenceTier = 'Novice' | 'Developing' | 'Proficient' | 'Advanced' | 'Master';

export interface OrganizationalIntelligenceReport {
  dimensions: DimensionIntelligenceScore[];
  /** Composite score across all dimensions (0-1). */
  compositeScore: number;
  /** Overall percentage. */
  compositePercentage: number;
  /** Intelligence tier label. */
  intelligenceTier: IntelligenceTier;
  generatedAt: string;
}

// ============================================================
// OrganizationalIntelligenceEngine
// ============================================================

export class OrganizationalIntelligenceEngine {
  /**
   * Compute organizational intelligence from sessions.
   *
   * @param sessions  All sessions
   * @returns OrganizationalIntelligenceReport
   */
  computeReport(sessions: RealitySession[]): OrganizationalIntelligenceReport {
    const dimensions: DimensionIntelligenceScore[] = [
      this.scoreEvidenceQuality(sessions),
      this.scoreInsightQuality(sessions),
      this.scoreResearchQuality(sessions),
      this.scoreMemoryQuality(sessions),
      this.scoreIntegrityQuality(sessions),
      this.scoreAdoptionQuality(sessions),
    ];

    const totalScore = dimensions.reduce((sum, d) => sum + d.score, 0);
    const totalMax = dimensions.reduce((sum, d) => sum + d.maxScore, 0);
    const compositeScore = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) / 100 : 0;
    const compositePercentage = Math.round(compositeScore * 100);
    const intelligenceTier = this.determineTier(compositePercentage);

    return {
      dimensions,
      compositeScore,
      compositePercentage,
      intelligenceTier,
      generatedAt: new Date().toISOString(),
    };
  }

  // ---- Dimension scoring ----

  private scoreEvidenceQuality(sessions: RealitySession[]): DimensionIntelligenceScore {
    const reviewed = sessions.filter((s) => s.sessionReview !== null);
    const withScores = reviewed.filter((s) => s.sessionReview!.processAdherenceScore > 0);
    const totalPotential = sessions.length;

    const score = totalPotential > 0 ? Math.round((withScores.length / totalPotential) * 10) / 10 : 0;

    return {
      dimension: 'evidence_quality',
      label: 'Evidence Quality',
      score,
      maxScore: 1,
      percentage: Math.round(score * 100),
      detail: `${withScores.length} of ${totalPotential} sessions have review evidence`,
    };
  }

  private scoreInsightQuality(sessions: RealitySession[]): DimensionIntelligenceScore {
    const withReviews = sessions.filter((s) => s.sessionReview !== null);
    const highQuality = withReviews.filter((s) => s.sessionReview!.processAdherenceScore >= 70);
    const totalPotential = sessions.length;

    // Score based on ratio of high-quality reviews
    const score = totalPotential > 0 ? Math.round((highQuality.length / Math.max(1, totalPotential)) * 10) / 10 : 0;

    return {
      dimension: 'insight_quality',
      label: 'Insight Quality',
      score,
      maxScore: 1,
      percentage: Math.round(score * 100),
      detail: `${highQuality.length} high-quality insights from ${withReviews.length} reviewed sessions`,
    };
  }

  private scoreResearchQuality(sessions: RealitySession[]): DimensionIntelligenceScore {
    const withAnalysis = sessions.filter((s) => s.topDownAnalysis !== null);
    const withConfidence = withAnalysis.filter((s) => s.topDownAnalysis!.overallConfidence !== 'LOW');

    const score = withAnalysis.length > 0
      ? Math.round((withConfidence.length / withAnalysis.length) * 10) / 10
      : 0;

    return {
      dimension: 'research_quality',
      label: 'Research Quality',
      score,
      maxScore: 1,
      percentage: Math.round(score * 100),
      detail: `${withConfidence.length} of ${withAnalysis.length} analyses have adequate confidence`,
    };
  }

  private scoreMemoryQuality(sessions: RealitySession[]): DimensionIntelligenceScore {
    const withReviews = sessions.filter((s) => s.sessionReview !== null);
    const withReflections = withReviews.filter(
      (s) => s.sessionReview!.whatWentWell.length > 0 || s.sessionReview!.whatToImprove.length > 0,
    );

    const score = withReviews.length > 0
      ? Math.round((withReflections.length / withReviews.length) * 10) / 10
      : 0;

    return {
      dimension: 'memory_quality',
      label: 'Memory Quality',
      score,
      maxScore: 1,
      percentage: Math.round(score * 100),
      detail: `${withReflections.length} of ${withReviews.length} reviews contain reflections`,
    };
  }

  private scoreIntegrityQuality(sessions: RealitySession[]): DimensionIntelligenceScore {
    const completed = sessions.filter((s) => s.status === 'COMPLETED' || s.sessionReview !== null);
    const started = sessions.filter((s) => s.topDownAnalysis !== null);

    // Score based on completion rate — higher completion = better process integrity
    const score = started.length > 0
      ? Math.round((completed.length / started.length) * 10) / 10
      : 0;

    return {
      dimension: 'integrity_quality',
      label: 'Integrity Quality',
      score,
      maxScore: 1,
      percentage: Math.round(score * 100),
      detail: `${completed.length} completed sessions from ${started.length} started analyses`,
    };
  }

  private scoreAdoptionQuality(sessions: RealitySession[]): DimensionIntelligenceScore {
    const uniqueIds = new Set(sessions.map((s) => s.id));
    // Higher density of sessions = better adoption
    const months = this.countActiveMonths(sessions);
    const density = months > 0 ? Math.round((sessions.length / months) * 10) / 10 : 0;

    const score = Math.min(1, density / 5); // Normalize: 5+ sessions per month = full score

    return {
      dimension: 'adoption_quality',
      label: 'Adoption Quality',
      score,
      maxScore: 1,
      percentage: Math.round(score * 100),
      detail: `${uniqueIds.size} unique sessions across ${months} months (${density}/month)`,
    };
  }

  // ---- Tier determination ----

  private determineTier(percentage: number): IntelligenceTier {
    if (percentage >= 80) return 'Master';
    if (percentage >= 60) return 'Advanced';
    if (percentage >= 40) return 'Proficient';
    if (percentage >= 20) return 'Developing';
    return 'Novice';
  }

  // ---- Utility ----

  private countActiveMonths(sessions: RealitySession[]): number {
    if (sessions.length === 0) return 0;
    const months = new Set<string>();
    for (const s of sessions) {
      months.add(`${s.createdAt.getFullYear()}-${s.createdAt.getMonth()}`);
    }
    return months.size;
  }
}
