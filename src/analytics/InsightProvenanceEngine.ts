// ============================================================
// src/analytics/InsightProvenanceEngine.ts
//
// WR-2.1 Workstream B: Insight Provenance.
//
// Records provenance metadata for every generated insight:
//   - Source engine that produced the insight
//   - Evidence inputs used
//   - Generation timestamp
//   - Rule path (logic path that produced the insight)
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles empty/missing data gracefully
//   3. Deterministic — same input always same output
//   4. No black-box outputs
//   5. No AI-generated recommendations
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import type { WorkflowInsight } from './WorkflowInsightEngine';

// ============================================================
// Types
// ============================================================

/** Identifies which analytics engine produced an insight. */
export type SourceEngine =
  | 'SessionOutcomeAnalytics'
  | 'ProcessAdherenceAnalytics'
  | 'ValidationFailureAnalytics'
  | 'WaitingDisciplineAnalytics'
  | 'EntryQualityAnalytics'
  | 'AdherenceOutcomeCorrelation'
  | 'WorkflowMetrics'
  | 'InsightTrendAnalyzer'
  | 'UNKNOWN';

/** Provenance metadata for a single generated insight. */
export interface InsightProvenance {
  /** The insight ID this provenance corresponds to. */
  insightId: string;
  /** The analytics engine that produced this insight. */
  sourceEngine: SourceEngine;
  /** Human-readable description of the rule/logic path. */
  rulePath: string;
  /** Evidence inputs consumed to generate this insight. */
  evidenceInputs: string[];
  /** Timestamp when this provenance was recorded. */
  recordedAt: Date;
}

/** Full generation record — insight + provenance paired. */
export interface InsightGenerationRecord {
  /** The generated insight. */
  insight: WorkflowInsight;
  /** Its provenance. */
  provenance: InsightProvenance;
}

/** Complete provenance report for all insights. */
export interface ProvenanceReport {
  /** Number of insights with provenance. */
  totalInsights: number;
  /** All generation records (insight + provenance pairs). */
  records: InsightGenerationRecord[];
  /** Aggregate source engine breakdown. */
  engineBreakdown: { engine: SourceEngine; count: number; percentage: number }[];
}

// ============================================================
// Helpers — map insight categories to source engines and rules
// ============================================================

const CATEGORY_ENGINE_MAP: Record<string, SourceEngine> = {
  ADHERENCE: 'ProcessAdherenceAnalytics',
  VALIDATION: 'ValidationFailureAnalytics',
  WAITING: 'WaitingDisciplineAnalytics',
  ENTRY: 'EntryQualityAnalytics',
  OUTCOME: 'AdherenceOutcomeCorrelation',
  TREND: 'InsightTrendAnalyzer',
};

function resolveEngine(category: string): SourceEngine {
  return CATEGORY_ENGINE_MAP[category] ?? 'UNKNOWN';
}

function resolveRulePath(insight: WorkflowInsight): string {
  if (insight.title.includes('Overall') || insight.title.includes('Average')) {
    return `${insight.category}::aggregate`;
  }
  if (insight.title.includes('Phase') || insight.title.includes('Trend')) {
    return `${insight.category}::trend_analysis`;
  }
  if (insight.title.includes('Failure') || insight.title.includes('Bottleneck')) {
    return `${insight.category}::failure_detection`;
  }
  if (insight.title.includes('Rate') || insight.title.includes('Rate')) {
    return `${insight.category}::rate_calculation`;
  }
  if (insight.title.includes('Outcome') || insight.title.includes('Score')) {
    return `${insight.category}::outcome_correlation`;
  }
  if (insight.title.includes('KPOI') || insight.title.includes('Waiting')) {
    return `${insight.category}::waiting_discipline`;
  }
  if (insight.title.includes('Entry') || insight.title.includes('Confirmation')) {
    return `${insight.category}::entry_quality`;
  }
  if (insight.title.includes('Abandoned')) {
    return `${insight.category}::session_completion`;
  }
  return `${insight.category}::general`;
}

function resolveEvidenceInputs(insight: WorkflowInsight, sessions: RealitySession[]): string[] {
  const inputs: string[] = [];
  const sidCount = sessions.length;

  if (insight.category === 'ADHERENCE') {
    inputs.push(`Phase adherence computed from ${sidCount} sessions`);
    if (sessions.some((s) => s.sessionReview?.processAdherenceScore != null)) {
      inputs.push(`Adherence scores from session reviews`);
    }
  }

  if (insight.category === 'VALIDATION') {
    const invalidationCount = sessions.reduce(
      (sum, s) =>
        sum + s.phaseTransitions.filter((t) => t.reason.toLowerCase().includes('invalidat')).length,
      0,
    );
    inputs.push(`Phase transition invalidation events: ${invalidationCount} total`);
  }

  if (insight.category === 'WAITING') {
    const waitingCount = sessions.filter((s) => s.waitingState).length;
    const poiCount = sessions.filter((s) => s.poiContact).length;
    inputs.push(`Waiting state sessions: ${waitingCount}`);
    inputs.push(`POI contact sessions: ${poiCount}`);
  }

  if (insight.category === 'ENTRY') {
    const entryCount = sessions.filter((s) => s.entrySequence).length;
    inputs.push(`Entry sequence sessions: ${entryCount}`);
  }

  if (insight.category === 'OUTCOME') {
    const completed = sessions.filter((s) => s.completedAt).length;
    const abandoned = sessions.filter((s) => !s.completedAt && s.phaseTransitions.length > 0).length;
    inputs.push(`Completed sessions: ${completed}`);
    inputs.push(`Abandoned or partial sessions: ${abandoned}`);
  }

  if (insight.category === 'TREND') {
    inputs.push(`Trend analysis across ${sidCount} sessions`);
    inputs.push(`First-half vs second-half comparison`);
  }

  return inputs;
}

// ============================================================
// InsightProvenanceEngine Class
// ============================================================

export class InsightProvenanceEngine {
  /**
   * Generate provenance metadata for a set of insights.
   *
   * @param insights  Generated WorkflowInsight objects
   * @param sessions  Source sessions used to generate insights
   * @returns ProvenanceReport
   */
  generateProvenance(
    insights: WorkflowInsight[],
    sessions: RealitySession[],
  ): ProvenanceReport {
    if (insights.length === 0) {
      return {
        totalInsights: 0,
        records: [],
        engineBreakdown: [],
      };
    }

    const recordedAt = new Date();
    const records: InsightGenerationRecord[] = [];

    for (const insight of insights) {
      const sourceEngine = resolveEngine(insight.category);
      const rulePath = resolveRulePath(insight);
      const evidenceInputs = resolveEvidenceInputs(insight, sessions);

      const provenance: InsightProvenance = {
        insightId: insight.id,
        sourceEngine,
        rulePath,
        evidenceInputs,
        recordedAt,
      };

      records.push({ insight, provenance });
    }

    // Engine breakdown
    const engineCounts = new Map<SourceEngine, number>();
    for (const r of records) {
      engineCounts.set(r.provenance.sourceEngine, (engineCounts.get(r.provenance.sourceEngine) ?? 0) + 1);
    }
    const engineBreakdown = Array.from(engineCounts.entries()).map(([engine, count]) => ({
      engine,
      count,
      percentage: Math.round((count / insights.length) * 100),
    }));
    engineBreakdown.sort((a, b) => b.count - a.count);

    return {
      totalInsights: insights.length,
      records,
      engineBreakdown,
    };
  }
}
