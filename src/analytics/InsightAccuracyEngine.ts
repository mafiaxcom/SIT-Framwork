// ============================================================
// src/analytics/InsightAccuracyEngine.ts
//
// WR-3.0 Workstream B: Insight Accuracy Audit.
//
// Measures whether generated insights accurately describe
// practitioner behavior by comparing against human reviewer
// assessments.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. No recommendations — audit only
// ============================================================

// ============================================================
// Types
// ============================================================

export type ReviewerAssessment = 'ACCURATE' | 'PARTIALLY_ACCURATE' | 'MISLEADING' | 'NOT_USEFUL';

/** A single audited insight with its evidence trail and assessment. */
export interface InsightAuditRecord {
  insightId: string;
  insightTitle: string;
  insightCategory: string;
  evidenceTrail: string[];
  assessment: ReviewerAssessment;
  reviewerNotes: string;
  assessedAt: Date;
}

export interface InsightAccuracyMetrics {
  totalAudited: number;
  accurateCount: number;
  partiallyAccurateCount: number;
  misleadingCount: number;
  notUsefulCount: number;
  accuracyRate: number;
  misleadingRate: number;
  usefulInsightRate: number;
}

export interface InsightAccuracyReport {
  audits: InsightAuditRecord[];
  metrics: InsightAccuracyMetrics;
}

// ============================================================
// InsightAccuracyEngine Class
// ============================================================

export class InsightAccuracyEngine {
  /**
   * Produce an accuracy report from a list of audited insight records.
   *
   * @param audits  Array of InsightAuditRecord (pre-assessed insights)
   * @returns InsightAccuracyReport with aggregated metrics
   */
  computeReport(audits: InsightAuditRecord[]): InsightAccuracyReport {
    const total = audits.length;

    const accurateCount = audits.filter((a) => a.assessment === 'ACCURATE').length;
    const partiallyAccurateCount = audits.filter((a) => a.assessment === 'PARTIALLY_ACCURATE').length;
    const misleadingCount = audits.filter((a) => a.assessment === 'MISLEADING').length;
    const notUsefulCount = audits.filter((a) => a.assessment === 'NOT_USEFUL').length;

    return {
      audits,
      metrics: {
        totalAudited: total,
        accurateCount,
        partiallyAccurateCount,
        misleadingCount,
        notUsefulCount,
        accuracyRate: total > 0 ? Math.round((accurateCount / total) * 10000) / 100 : 0,
        misleadingRate: total > 0 ? Math.round((misleadingCount / total) * 10000) / 100 : 0,
        usefulInsightRate: total > 0
          ? Math.round(((accurateCount + partiallyAccurateCount) / total) * 10000) / 100
          : 0,
      },
    };
  }
}
