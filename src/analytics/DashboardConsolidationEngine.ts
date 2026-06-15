// ============================================================
// src/analytics/DashboardConsolidationEngine.ts
//
// WR-6.1 Workstream C: Dashboard Consolidation Audit.
//
// Analyzes overlap across all analytics dashboards:
//   - WorkflowAnalyticsDashboard
//   - ExecutiveAnalyticsDashboard
//   - PractitionerIntelligenceDashboard
//   - ExplainabilityDashboard
//   - ResearchDashboard
//   - KnowledgeDashboard
//   - OrganizationalIntelligenceDashboard
//
// Audit only — no dashboard redesign.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Deterministic — same input always same output
//   3. Null-safe — handles empty data gracefully
// ============================================================

// ============================================================
// Types
// ============================================================

export interface DashboardMetric {
  /** The logical metric name (e.g. "sessionCount", "adherenceRate"). */
  name: string;
  /** Human-readable label (e.g. "Completed Sessions", "Adherence Rate"). */
  label: string;
  /** Which dashboards display this metric. */
  displayedIn: string[];
  /** Whether the metric appears in more than one dashboard. */
  isDuplicate: boolean;
  /** Category of the metric. */
  category: 'adherence' | 'completion' | 'validation' | 'insight' | 'evidence' | 'intelligence' | 'knowledge' | 'conflict' | 'performance' | 'demographic' | 'research' | 'other';
}

export interface DashboardOverlapEntry {
  /** Dashboard name. */
  dashboard: string;
  /** Total metrics displayed on this dashboard. */
  totalMetrics: number;
  /** Metrics only on this dashboard (unique). */
  uniqueMetrics: DashboardMetric[];
  /** Metrics shared with at least one other dashboard. */
  sharedMetrics: DashboardMetric[];
}

export interface OverlapMatrixEntry {
  dashboardA: string;
  dashboardB: string;
  sharedMetricCount: number;
  overlapPercentage: number; // 0-100
}

export interface ConsolidationRecommendation {
  /** Summary of the recommendation. */
  summary: string;
  /** Which dashboards are involved. */
  involvedDashboards: string[];
  /** Which metrics are duplicated. */
  duplicatedMetrics: string[];
  /** Suggested action. */
  action: 'merge' | 'deduplicate' | 'reorganize' | 'keep';
  /** Priority. */
  priority: 'high' | 'medium' | 'low';
}

export interface DashboardConsolidationReport {
  entries: DashboardOverlapEntry[];
  overlapMatrix: OverlapMatrixEntry[];
  duplicateMetrics: DashboardMetric[];
  uniqueMetricsAcrossAll: DashboardMetric[];
  totalDashboards: number;
  totalUniqueMetrics: number;
  totalDuplicateMetrics: number;
  consolidationRecommendations: ConsolidationRecommendation[];
  /** Overall consolidation score — higher means more consolidated. */
  consolidationScore: number;
}

// ============================================================
// Known dashboard metric registry (static — deterministic)
// ============================================================

interface DashboardMetricDescriptor {
  name: string;
  label: string;
  category: DashboardMetric['category'];
  dashboards: string[];
}

const DASHBOARD_METRICS: DashboardMetricDescriptor[] = [
  // ── WorkflowAnalyticsDashboard ──
  { name: 'sessionCount', label: 'Total Sessions', category: 'completion', dashboards: ['WorkflowAnalyticsDashboard', 'ExecutiveAnalyticsDashboard', 'ResearchDashboard'] },
  { name: 'completionRate', label: 'Completion Rate', category: 'completion', dashboards: ['WorkflowAnalyticsDashboard', 'ResearchDashboard'] },
  { name: 'adherenceRate', label: 'Adherence Rate', category: 'adherence', dashboards: ['WorkflowAnalyticsDashboard', 'ExecutiveAnalyticsDashboard'] },
  { name: 'averageScore', label: 'Average Score', category: 'performance', dashboards: ['WorkflowAnalyticsDashboard', 'ExecutiveAnalyticsDashboard'] },
  { name: 'invalidationRate', label: 'Invalidation Rate', category: 'validation', dashboards: ['WorkflowAnalyticsDashboard'] },
  { name: 'stepCompletionRates', label: 'Step Completion Rates', category: 'completion', dashboards: ['WorkflowAnalyticsDashboard'] },
  { name: 'timePerStep', label: 'Time Per Step', category: 'performance', dashboards: ['WorkflowAnalyticsDashboard'] },
  { name: 'workflowDistribution', label: 'Workflow Distribution', category: 'adherence', dashboards: ['WorkflowAnalyticsDashboard'] },

  // ── ExecutiveAnalyticsDashboard ──
  { name: 'mentorAlignmentScore', label: 'Mentor Alignment Score', category: 'adherence', dashboards: ['ExecutiveAnalyticsDashboard'] },
  { name: 'improvementScore', label: 'Improvement Score', category: 'performance', dashboards: ['ExecutiveAnalyticsDashboard'] },
  { name: 'adherenceTrend', label: 'Adherence Trend', category: 'adherence', dashboards: ['ExecutiveAnalyticsDashboard'] },
  { name: 'waitingTrend', label: 'Waiting Discipline Trend', category: 'adherence', dashboards: ['ExecutiveAnalyticsDashboard'] },
  { name: 'validationTrend', label: 'Validation Trend', category: 'validation', dashboards: ['ExecutiveAnalyticsDashboard'] },
  { name: 'totalInsights', label: 'Total Insights', category: 'insight', dashboards: ['ExecutiveAnalyticsDashboard', 'PractitionerIntelligenceDashboard'] },
  { name: 'insightValidationRate', label: 'Insight Validation Rate', category: 'insight', dashboards: ['ExecutiveAnalyticsDashboard', 'PractitionerIntelligenceDashboard'] },
  { name: 'evidenceRecords', label: 'Evidence Records', category: 'evidence', dashboards: ['ExecutiveAnalyticsDashboard', 'ExplainabilityDashboard'] },

  // ── PractitionerIntelligenceDashboard ──
  { name: 'archetypeClassification', label: 'Archetype Classification', category: 'intelligence', dashboards: ['PractitionerIntelligenceDashboard', 'IntelligenceVerificationDashboard'] },
  { name: 'coachingInsights', label: 'Coaching Insights', category: 'insight', dashboards: ['PractitionerIntelligenceDashboard'] },
  { name: 'workflowInsights', label: 'Workflow Insights', category: 'insight', dashboards: ['PractitionerIntelligenceDashboard'] },
  { name: 'traderProgression', label: 'Trader Progression', category: 'performance', dashboards: ['PractitionerIntelligenceDashboard'] },
  { name: 'populationTrends', label: 'Population Trends', category: 'demographic', dashboards: ['PractitionerIntelligenceDashboard', 'ResearchDashboard'] },

  // ── ExplainabilityDashboard ──
  { name: 'evidenceTrails', label: 'Evidence Trails', category: 'evidence', dashboards: ['ExplainabilityDashboard'] },
  { name: 'provenanceRecords', label: 'Provenance Records', category: 'evidence', dashboards: ['ExplainabilityDashboard'] },
  { name: 'replaySnapshots', label: 'Replay Snapshots', category: 'intelligence', dashboards: ['ExplainabilityDashboard'] },
  { name: 'replayConsistency', label: 'Replay Consistency', category: 'intelligence', dashboards: ['ExplainabilityDashboard'] },

  // ── IntelligenceVerificationDashboard ──
  { name: 'insightAccuracy', label: 'Insight Accuracy', category: 'insight', dashboards: ['IntelligenceVerificationDashboard'] },
  { name: 'archetypeStability', label: 'Archetype Stability', category: 'intelligence', dashboards: ['IntelligenceVerificationDashboard'] },
  { name: 'progressionReliability', label: 'Progression Reliability', category: 'performance', dashboards: ['IntelligenceVerificationDashboard'] },
  { name: 'benchmarkCoverage', label: 'Benchmark Coverage', category: 'performance', dashboards: ['IntelligenceVerificationDashboard', 'ResearchDashboard'] },

  // ── ResearchDashboard ──
  { name: 'longitudinalFindings', label: 'Longitudinal Findings', category: 'research', dashboards: ['ResearchDashboard'] },
  { name: 'cohortComparisons', label: 'Cohort Comparisons', category: 'research', dashboards: ['ResearchDashboard'] },
  { name: 'growthRates', label: 'Growth Rates', category: 'research', dashboards: ['ResearchDashboard'] },
  { name: 'cohortStability', label: 'Cohort Stability', category: 'research', dashboards: ['ResearchDashboard'] },
  { name: 'datasetStatus', label: 'Dataset Status', category: 'research', dashboards: ['ResearchDashboard'] },
  { name: 'interventionEffectiveness', label: 'Intervention Effectiveness', category: 'research', dashboards: ['ResearchDashboard'] },
  { name: 'platformMaturity', label: 'Platform Maturity', category: 'research', dashboards: ['ResearchDashboard'] },
  { name: 'validatorTrends', label: 'Validator Failure Trends', category: 'validation', dashboards: ['ResearchDashboard'] },

  // ── KnowledgeDashboard ──
  { name: 'institutionalMemories', label: 'Institutional Memories', category: 'knowledge', dashboards: ['KnowledgeDashboard'] },
  { name: 'persistentPatterns', label: 'Persistent Patterns', category: 'knowledge', dashboards: ['KnowledgeDashboard'] },
  { name: 'knowledgeRelationships', label: 'Knowledge Relationships', category: 'knowledge', dashboards: ['KnowledgeDashboard'] },
  { name: 'commonBreakdowns', label: 'Common Breakdowns', category: 'knowledge', dashboards: ['KnowledgeDashboard'] },
  { name: 'reliableBehaviors', label: 'Reliable Behaviors', category: 'knowledge', dashboards: ['KnowledgeDashboard'] },

  // ── OrganizationalIntelligenceDashboard ──
  { name: 'learningVelocity', label: 'Learning Velocity', category: 'intelligence', dashboards: ['OrganizationalIntelligenceDashboard'] },
  { name: 'knowledgeEvolution', label: 'Knowledge Evolution', category: 'knowledge', dashboards: ['OrganizationalIntelligenceDashboard'] },
  { name: 'intelligenceDimensions', label: 'Intelligence Dimensions', category: 'intelligence', dashboards: ['OrganizationalIntelligenceDashboard'] },
  { name: 'knowledgeConflicts', label: 'Knowledge Conflicts', category: 'conflict', dashboards: ['OrganizationalIntelligenceDashboard'] },
  { name: 'metaLearningIntegrity', label: 'Meta-Learning Integrity', category: 'intelligence', dashboards: ['OrganizationalIntelligenceDashboard'] },
];

const ALL_DASHBOARDS: string[] = [
  'WorkflowAnalyticsDashboard',
  'ExecutiveAnalyticsDashboard',
  'PractitionerIntelligenceDashboard',
  'ExplainabilityDashboard',
  'IntelligenceVerificationDashboard',
  'ResearchDashboard',
  'KnowledgeDashboard',
  'OrganizationalIntelligenceDashboard',
];

// ============================================================
// DashboardConsolidationEngine
// ============================================================

export class DashboardConsolidationEngine {
  /**
   * Analyze dashboard overlap and produce a consolidation report.
   *
   * @returns DashboardConsolidationReport
   */
  analyze(): DashboardConsolidationReport {
    // Build per-dashboard metric sets
    const dashboardMetricsMap = new Map<string, DashboardMetricDescriptor[]>();
    for (const db of ALL_DASHBOARDS) {
      dashboardMetricsMap.set(db, []);
    }
    for (const metric of DASHBOARD_METRICS) {
      for (const db of metric.dashboards) {
        const list = dashboardMetricsMap.get(db);
        if (list) {
          list.push(metric);
        }
      }
    }

    // Identify duplicate metrics (appear in 2+ dashboards)
    const duplicateMetrics: DashboardMetric[] = [];
    const uniqueMetricsAcrossAll: DashboardMetric[] = [];

    const metricDashboardMap = new Map<string, string[]>();
    for (const metric of DASHBOARD_METRICS) {
      const existing = metricDashboardMap.get(metric.name) ?? [];
      metricDashboardMap.set(metric.name, [...existing, ...metric.dashboards]);
    }

    for (const [name, dashboards] of metricDashboardMap) {
      const original = DASHBOARD_METRICS.find((m) => m.name === name)!;
      const entry: DashboardMetric = {
        name,
        label: original.label,
        displayedIn: [...new Set(dashboards)],
        isDuplicate: new Set(dashboards).size >= 2,
        category: original.category,
      };
      if (entry.isDuplicate) {
        duplicateMetrics.push(entry);
      } else {
        uniqueMetricsAcrossAll.push(entry);
      }
    }

    // Build per-dashboard entries
    const entries: DashboardOverlapEntry[] = ALL_DASHBOARDS.map((db) => {
      const metrics = dashboardMetricsMap.get(db) ?? [];
      const metricNames = new Set(metrics.map((m) => m.name));

      const allUnique: DashboardMetric[] = [];
      const allShared: DashboardMetric[] = [];

      for (const m of DASHBOARD_METRICS) {
        if (!metricNames.has(m.name)) continue;
        const displayIn = metricDashboardMap.get(m.name) ?? [];
        const entry: DashboardMetric = {
          name: m.name,
          label: m.label,
          displayedIn: [...new Set(displayIn)],
          isDuplicate: new Set(displayIn).size >= 2,
          category: m.category,
        };
        if (entry.isDuplicate) {
          allShared.push(entry);
        } else {
          allUnique.push(entry);
        }
      }

      return {
        dashboard: db,
        totalMetrics: metrics.length,
        uniqueMetrics: allUnique,
        sharedMetrics: allShared,
      };
    });

    // Overlap matrix
    const overlapMatrix: OverlapMatrixEntry[] = [];
    for (let i = 0; i < ALL_DASHBOARDS.length; i++) {
      for (let j = i + 1; j < ALL_DASHBOARDS.length; j++) {
        const aMetrics = new Set((dashboardMetricsMap.get(ALL_DASHBOARDS[i]) ?? []).map((m) => m.name));
        const bMetrics = new Set((dashboardMetricsMap.get(ALL_DASHBOARDS[j]) ?? []).map((m) => m.name));
        const shared = [...aMetrics].filter((m) => bMetrics.has(m));
        const maxMetrics = Math.max(aMetrics.size, bMetrics.size);
        const overlapPercentage = maxMetrics > 0
          ? Math.round((shared.length / maxMetrics) * 100)
          : 0;

        if (shared.length > 0) {
          overlapMatrix.push({
            dashboardA: ALL_DASHBOARDS[i],
            dashboardB: ALL_DASHBOARDS[j],
            sharedMetricCount: shared.length,
            overlapPercentage,
          });
        }
      }
    }

    // Consolidation recommendations
    const consolidationRecommendations = this.generateRecommendations(duplicateMetrics, overlapMatrix);

    // Consolidation score: higher means better consolidated
    const totalDashboards = ALL_DASHBOARDS.length;
    const totalUniqueMetrics = uniqueMetricsAcrossAll.length;
    const totalDuplicateMetrics = duplicateMetrics.length;
    const totalMetrics = DASHBOARD_METRICS.length;

    // Score: % of metrics that are unique + penalty for high duplication
    const uniquenessRatio = totalMetrics > 0 ? totalUniqueMetrics / totalMetrics : 0;
    const overlapDensity = overlapMatrix.length / Math.max(1, (totalDashboards * (totalDashboards - 1)) / 2);
    const consolidationScore = Math.round((uniquenessRatio * 60 + (1 - overlapDensity) * 40));

    return {
      entries,
      overlapMatrix,
      duplicateMetrics,
      uniqueMetricsAcrossAll,
      totalDashboards,
      totalUniqueMetrics,
      totalDuplicateMetrics,
      consolidationRecommendations,
      consolidationScore,
    };
  }

  private generateRecommendations(
    duplicates: DashboardMetric[],
    overlapMatrix: OverlapMatrixEntry[],
  ): ConsolidationRecommendation[] {
    const recommendations: ConsolidationRecommendation[] = [];

    // Check for Executive <-> Practitioner overlap on insights
    const insightDuplicates = duplicates.filter(
      (d) => d.name === 'totalInsights' || d.name === 'insightValidationRate',
    );
    if (insightDuplicates.length > 0) {
      recommendations.push({
        summary: 'Insight metrics (totalInsights, insightValidationRate) appear on both ExecutiveAnalyticsDashboard and PractitionerIntelligenceDashboard. Consider consolidating insight metrics onto PractitionerIntelligenceDashboard and referencing from ExecutiveAnalyticsDashboard.',
        involvedDashboards: ['ExecutiveAnalyticsDashboard', 'PractitionerIntelligenceDashboard'],
        duplicatedMetrics: insightDuplicates.map((d) => d.name),
        action: 'deduplicate',
        priority: 'medium',
      });
    }

    // Check for high-overlap pairs
    for (const entry of overlapMatrix) {
      if (entry.overlapPercentage >= 50) {
        recommendations.push({
          summary: `${entry.dashboardA} and ${entry.dashboardB} share ${entry.sharedMetricCount} metrics (${entry.overlapPercentage}% overlap). Consider whether these dashboards serve distinct audiences.`,
          involvedDashboards: [entry.dashboardA, entry.dashboardB],
          duplicatedMetrics: [],
          action: 'reorganize',
          priority: entry.overlapPercentage >= 75 ? 'high' : 'medium',
        });
      }
    }

    // Check for sessionCount duplication
    const sessionCountDuplicates = duplicates.filter((d) => d.name === 'sessionCount');
    if (sessionCountDuplicates.length > 0) {
      recommendations.push({
        summary: 'sessionCount is duplicated across 3 dashboards. Standardize as a reusable metric component.',
        involvedDashboards: sessionCountDuplicates[0]?.displayedIn ?? [],
        duplicatedMetrics: ['sessionCount'],
        action: 'deduplicate',
        priority: 'medium',
      });
    }

    return recommendations;
  }
}
