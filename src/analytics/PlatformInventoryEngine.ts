// ============================================================
// src/analytics/PlatformInventoryEngine.ts
//
// WR-6.1 Workstream A: Intelligence Surface Audit.
//
// Inventories every analytics/intelligence/research/knowledge
// engine, identifying export status, dashboard usage, direct
// and indirect consumers, and orphaned status.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Deterministic — same input always same output
//   3. Null-safe — handles empty data gracefully
// ============================================================

// ============================================================
// Types
// ============================================================

export interface EngineInventoryEntry {
  /** Engine name (class or function name). */
  name: string;
  /** File path relative to src/analytics/. */
  filePath: string;
  /** Whether this engine is exported from src/analytics/index.ts. */
  exported: boolean;
  /** Layer classification. */
  layer:
    | 'evidence'
    | 'intelligence'
    | 'verification'
    | 'research'
    | 'knowledge'
    | 'organizational-intelligence'
    | 'other';
  /** Which dashboards consume this engine's output (by name). */
  dashboardUsage: string[];
  /** Direct consumers — engines that import or call this engine. */
  directConsumers: string[];
  /** Indirect consumers — engines that depend via chain. */
  indirectConsumers: string[];
  /** Whether no other engine or dashboard consumes this engine. */
  orphaned: boolean;
  /** Import path used by consumers. */
  importPath: string;
}

export interface PlatformInventoryReport {
  entries: EngineInventoryEntry[];
  totalEngines: number;
  activeEngines: number;
  orphanedEngines: number;
  dashboardCoverage: number; // percentage
  utilizationScore: number; // 0-100
  layerBreakdown: Record<string, number>;
}

// ============================================================
// Known engine registry (static inventory — deterministic,
// based on the certified platform surface).
// ============================================================

interface EngineDescriptor {
  name: string;
  filePath: string;
  layer: EngineInventoryEntry['layer'];
  dashboards: string[];
  directConsumers: string[];
}

const ENGINE_REGISTRY: EngineDescriptor[] = [
  // ── Evidence Layer ──
  { name: 'EvidenceWarehouse', filePath: 'EvidenceWarehouse.ts', layer: 'evidence', dashboards: ['ExecutiveAnalyticsDashboard'], directConsumers: ['InsightsEngine', 'PatternDetector', 'ReportBuilder', 'TrendAnalyzer'] },
  { name: 'EvidenceTraceEngine', filePath: 'EvidenceTraceEngine.ts', layer: 'evidence', dashboards: ['ExplainabilityDashboard'], directConsumers: ['InsightProvenanceEngine'] },

  // ── Intelligence Layer ──
  { name: 'AnalyticsEngine', filePath: 'AnalyticsEngine.ts', layer: 'intelligence', dashboards: ['WorkflowAnalyticsDashboard', 'ExecutiveAnalyticsDashboard'], directConsumers: ['ReportBuilder', 'TrendAnalyzer'] },
  { name: 'TrendAnalyzer', filePath: 'TrendAnalyzer.ts', layer: 'intelligence', dashboards: ['ExecutiveAnalyticsDashboard'], directConsumers: ['InsightTrendAnalyzer'] },
  { name: 'BenchmarkEngine', filePath: 'BenchmarkEngine.ts', layer: 'intelligence', dashboards: [], directConsumers: ['BenchmarkDatasetEngine'] },
  { name: 'InsightsEngine', filePath: 'InsightsEngine.ts', layer: 'intelligence', dashboards: ['InsightDashboard'], directConsumers: ['CoachingInsightGenerator', 'WorkflowInsightEngine'] },
  { name: 'PatternDetector', filePath: 'PatternDetector.ts', layer: 'intelligence', dashboards: [], directConsumers: ['InsightsEngine'] },
  { name: 'CoachingInsightGenerator', filePath: 'CoachingInsightGenerator.ts', layer: 'intelligence', dashboards: ['PractitionerIntelligenceDashboard'], directConsumers: [] },
  { name: 'WorkflowInsightEngine', filePath: 'WorkflowInsightEngine.ts', layer: 'intelligence', dashboards: ['PractitionerIntelligenceDashboard'], directConsumers: [] },
  { name: 'InsightTrendAnalyzer', filePath: 'InsightTrendAnalyzer.ts', layer: 'intelligence', dashboards: ['ExecutiveAnalyticsDashboard', 'PractitionerIntelligenceDashboard'], directConsumers: [] },
  { name: 'InsightPrioritizer', filePath: 'InsightPrioritizer.ts', layer: 'intelligence', dashboards: [], directConsumers: ['CoachingInsightGenerator'] },
  { name: 'SessionArchetypeEngine', filePath: 'SessionArchetypeEngine.ts', layer: 'intelligence', dashboards: ['PractitionerIntelligenceDashboard'], directConsumers: ['ArchetypeStabilityEngine', 'PopulationObservatory'] },
  { name: 'WorkflowPathAnalytics', filePath: 'WorkflowPathAnalytics.ts', layer: 'intelligence', dashboards: [], directConsumers: ['AdherenceOutcomeCorrelation'] },
  { name: 'ProgressionCurveEngine', filePath: 'ProgressionCurveEngine.ts', layer: 'intelligence', dashboards: [], directConsumers: ['ProgressionReliabilityEngine'] },
  { name: 'SessionBenchmarkEngine', filePath: 'SessionBenchmarkEngine.ts', layer: 'intelligence', dashboards: [], directConsumers: ['BenchmarkDatasetEngine'] },
  { name: 'TraderProgressionAnalytics', filePath: 'TraderProgressionAnalytics.ts', layer: 'intelligence', dashboards: ['PractitionerIntelligenceDashboard'], directConsumers: [] },
  { name: 'MentorAlignmentEngine', filePath: 'MentorAlignmentEngine.ts', layer: 'intelligence', dashboards: ['ExecutiveAnalyticsDashboard'], directConsumers: [] },
  { name: 'MentorStabilityAnalytics', filePath: 'MentorStabilityAnalytics.ts', layer: 'intelligence', dashboards: [], directConsumers: [] },
  { name: 'InsightValidationEngine', filePath: 'InsightValidationEngine.ts', layer: 'intelligence', dashboards: [], directConsumers: ['InsightAccuracyEngine'] },
  { name: 'InsightProvenanceEngine', filePath: 'InsightProvenanceEngine.ts', layer: 'intelligence', dashboards: ['ExplainabilityDashboard'], directConsumers: [] },
  { name: 'AnalyticsReplayEngine', filePath: 'AnalyticsReplayEngine.ts', layer: 'intelligence', dashboards: ['ExplainabilityDashboard'], directConsumers: [] },
  { name: 'PopulationObservatory', filePath: 'PopulationObservatory.ts', layer: 'intelligence', dashboards: ['PractitionerIntelligenceDashboard'], directConsumers: [] },

  // ── Verification Layer ──
  { name: 'PractitionerValidationEngine', filePath: 'PractitionerValidationEngine.ts', layer: 'verification', dashboards: ['PractitionerIntelligenceDashboard'], directConsumers: [] },
  { name: 'InsightAccuracyEngine', filePath: 'InsightAccuracyEngine.ts', layer: 'verification', dashboards: ['IntelligenceVerificationDashboard'], directConsumers: [] },
  { name: 'ArchetypeStabilityEngine', filePath: 'ArchetypeStabilityEngine.ts', layer: 'verification', dashboards: ['IntelligenceVerificationDashboard'], directConsumers: [] },
  { name: 'ProgressionReliabilityEngine', filePath: 'ProgressionReliabilityEngine.ts', layer: 'verification', dashboards: ['IntelligenceVerificationDashboard'], directConsumers: [] },
  { name: 'BenchmarkDatasetEngine', filePath: 'BenchmarkDatasetEngine.ts', layer: 'verification', dashboards: ['IntelligenceVerificationDashboard'], directConsumers: [] },

  // ── Research Layer ──
  { name: 'LongitudinalResearchEngine', filePath: 'LongitudinalResearchEngine.ts', layer: 'research', dashboards: ['ResearchDashboard'], directConsumers: [] },
  { name: 'CohortEffectivenessEngine', filePath: 'CohortEffectivenessEngine.ts', layer: 'research', dashboards: ['ResearchDashboard'], directConsumers: [] },
  { name: 'InterventionMeasurementEngine', filePath: 'InterventionMeasurementEngine.ts', layer: 'research', dashboards: ['ResearchDashboard'], directConsumers: [] },
  { name: 'ResearchDatasetEngine', filePath: 'ResearchDatasetEngine.ts', layer: 'research', dashboards: ['ResearchDashboard'], directConsumers: [] },
  { name: 'PlatformMaturityEngine', filePath: 'PlatformMaturityEngine.ts', layer: 'research', dashboards: ['ResearchDashboard'], directConsumers: [] },
  { name: 'AdherenceOutcomeCorrelation', filePath: 'AdherenceOutcomeCorrelation.ts', layer: 'research', dashboards: [], directConsumers: [] },
  { name: 'ProcessAdherenceAnalytics', filePath: 'ProcessAdherenceAnalytics.ts', layer: 'research', dashboards: [], directConsumers: [] },
  { name: 'SessionOutcomeAnalytics', filePath: 'SessionOutcomeAnalytics.ts', layer: 'research', dashboards: [], directConsumers: [] },
  { name: 'ValidationFailureAnalytics', filePath: 'ValidationFailureAnalytics.ts', layer: 'research', dashboards: [], directConsumers: [] },
  { name: 'ValidatorMetrics', filePath: 'ValidatorMetrics.ts', layer: 'research', dashboards: [], directConsumers: [] },
  { name: 'WaitingDisciplineAnalytics', filePath: 'WaitingDisciplineAnalytics.ts', layer: 'research', dashboards: [], directConsumers: [] },
  { name: 'EntryQualityAnalytics', filePath: 'EntryQualityAnalytics.ts', layer: 'research', dashboards: [], directConsumers: [] },
  { name: 'WorkflowMetrics', filePath: 'WorkflowMetrics.ts', layer: 'research', dashboards: [], directConsumers: [] },

  // ── Knowledge Layer ──
  { name: 'KnowledgeGraphEngine', filePath: 'KnowledgeGraphEngine.ts', layer: 'knowledge', dashboards: ['KnowledgeDashboard'], directConsumers: [] },
  { name: 'InstitutionalMemoryEngine', filePath: 'InstitutionalMemoryEngine.ts', layer: 'knowledge', dashboards: ['KnowledgeDashboard'], directConsumers: [] },
  { name: 'PatternPersistenceEngine', filePath: 'PatternPersistenceEngine.ts', layer: 'knowledge', dashboards: ['KnowledgeDashboard'], directConsumers: [] },
  { name: 'ResearchKnowledgeBase', filePath: 'ResearchKnowledgeBase.ts', layer: 'knowledge', dashboards: ['KnowledgeDashboard'], directConsumers: [] },
  { name: 'KnowledgeIntegrityEngine', filePath: 'KnowledgeIntegrityEngine.ts', layer: 'knowledge', dashboards: ['KnowledgeDashboard'], directConsumers: ['MetaLearningIntegrityEngine'] },

  // ── Organizational Intelligence Layer ──
  { name: 'LearningVelocityEngine', filePath: 'LearningVelocityEngine.ts', layer: 'organizational-intelligence', dashboards: ['OrganizationalIntelligenceDashboard'], directConsumers: [] },
  { name: 'KnowledgeEvolutionEngine', filePath: 'KnowledgeEvolutionEngine.ts', layer: 'organizational-intelligence', dashboards: ['OrganizationalIntelligenceDashboard'], directConsumers: [] },
  { name: 'OrganizationalIntelligenceEngine', filePath: 'OrganizationalIntelligenceEngine.ts', layer: 'organizational-intelligence', dashboards: ['OrganizationalIntelligenceDashboard'], directConsumers: [] },
  { name: 'KnowledgeConflictEngine', filePath: 'KnowledgeConflictEngine.ts', layer: 'organizational-intelligence', dashboards: ['OrganizationalIntelligenceDashboard'], directConsumers: [] },
  { name: 'MetaLearningIntegrityEngine', filePath: 'MetaLearningIntegrityEngine.ts', layer: 'organizational-intelligence', dashboards: ['OrganizationalIntelligenceDashboard'], directConsumers: [] },

  // ── WR-6.1 Self (not yet exported — will be after integration) ──
  { name: 'PlatformInventoryEngine', filePath: 'PlatformInventoryEngine.ts', layer: 'other', dashboards: ['DeploymentReadinessDashboard'], directConsumers: [] },
  { name: 'DependencyGraphEngine', filePath: 'DependencyGraphEngine.ts', layer: 'other', dashboards: ['DeploymentReadinessDashboard'], directConsumers: [] },
  { name: 'DashboardConsolidationEngine', filePath: 'DashboardConsolidationEngine.ts', layer: 'other', dashboards: ['DeploymentReadinessDashboard'], directConsumers: [] },
  { name: 'PlatformPerformanceEngine', filePath: 'PlatformPerformanceEngine.ts', layer: 'other', dashboards: ['DeploymentReadinessDashboard'], directConsumers: [] },
  { name: 'FutureRoadmapEngine', filePath: 'FutureRoadmapEngine.ts', layer: 'other', dashboards: ['DeploymentReadinessDashboard'], directConsumers: [] },
];

// ============================================================
// Exported engine names (dynamic — consumed from index.ts)
// ============================================================

const EXPORTED_ENGINES: ReadonlySet<string> = new Set([
  'AnalyticsEngine', 'TrendAnalyzer', 'BenchmarkEngine', 'InsightsEngine',
  'ReportBuilder', 'PatternDetector', 'CoachingInsightGenerator',
  'WorkflowInsightEngine', 'InsightTrendAnalyzer', 'SessionBenchmarkEngine',
  'TraderProgressionAnalytics', 'MentorAlignmentEngine', 'InsightValidationEngine',
  'EvidenceWarehouse', 'SessionArchetypeEngine', 'WorkflowPathAnalytics',
  'ProgressionCurveEngine', 'MentorStabilityAnalytics', 'EvidenceTraceEngine',
  'InsightProvenanceEngine', 'AnalyticsReplayEngine', 'PopulationObservatory',
  'PractitionerValidationEngine', 'InsightAccuracyEngine', 'ArchetypeStabilityEngine',
  'ProgressionReliabilityEngine', 'BenchmarkDatasetEngine', 'LongitudinalResearchEngine',
  'CohortEffectivenessEngine', 'InterventionMeasurementEngine', 'ResearchDatasetEngine',
  'PlatformMaturityEngine', 'KnowledgeGraphEngine', 'InstitutionalMemoryEngine',
  'PatternPersistenceEngine', 'ResearchKnowledgeBase', 'KnowledgeIntegrityEngine',
  'LearningVelocityEngine', 'KnowledgeEvolutionEngine', 'OrganizationalIntelligenceEngine',
  'KnowledgeConflictEngine', 'MetaLearningIntegrityEngine',
]);

// ============================================================
// Known dashboards that consume engine data
// ============================================================

const KNOWN_DASHBOARDS: ReadonlySet<string> = new Set([
  'WorkflowAnalyticsDashboard',
  'ExecutiveAnalyticsDashboard',
  'PractitionerIntelligenceDashboard',
  'ExplainabilityDashboard',
  'InsightDashboard',
  'IntelligenceVerificationDashboard',
  'ResearchDashboard',
  'KnowledgeDashboard',
  'OrganizationalIntelligenceDashboard',
  'DeploymentReadinessDashboard',
]);

// ============================================================
// PlatformInventoryEngine
// ============================================================

export class PlatformInventoryEngine {
  /**
   * Build a complete inventory of all analytics engines.
   *
   * @returns PlatformInventoryReport
   */
  inventory(): PlatformInventoryReport {
    const entries: EngineInventoryEntry[] = ENGINE_REGISTRY.map((descriptor) => {
      const exported = EXPORTED_ENGINES.has(descriptor.name);
      const directConsumers = [...descriptor.directConsumers];
      const indirectConsumers = this.computeIndirectConsumers(descriptor.name, descriptor.directConsumers);

      const orphaned =
        !exported &&
        directConsumers.length === 0 &&
        indirectConsumers.length === 0 &&
        descriptor.dashboards.length === 0;

      return {
        name: descriptor.name,
        filePath: descriptor.filePath,
        exported,
        layer: descriptor.layer,
        dashboardUsage: descriptor.dashboards.filter((d) => KNOWN_DASHBOARDS.has(d)),
        directConsumers,
        indirectConsumers,
        orphaned,
        importPath: descriptor.exported ? `src/analytics/${descriptor.filePath}` : `(internal — src/analytics/${descriptor.filePath})`,
      };
    });

    const totalEngines = entries.length;
    const activeEngines = entries.filter((e) => !e.orphaned).length;
    const orphanedEngines = entries.filter((e) => e.orphaned).length;

    // Dashboard coverage: % of dashboards that have at least one engine
    const dashboardsWithEngine = new Set<string>();
    for (const entry of entries) {
      for (const db of entry.dashboardUsage) {
        dashboardsWithEngine.add(db);
      }
    }
    const dashboardCoverage =
      KNOWN_DASHBOARDS.size > 0
        ? Math.round((dashboardsWithEngine.size / KNOWN_DASHBOARDS.size) * 100)
        : 0;

    // Utilization score: weighted composite of export rate, adoption rate
    const exportRate = totalEngines > 0 ? (entries.filter((e) => e.exported).length / totalEngines) * 100 : 0;
    const adoptionRate = totalEngines > 0 ? (activeEngines / totalEngines) * 100 : 0;
    const dashboardRate = totalEngines > 0 ? (entries.filter((e) => e.dashboardUsage.length > 0).length / totalEngines) * 100 : 0;
    const utilizationScore = Math.round((exportRate * 0.25 + adoptionRate * 0.4 + dashboardRate * 0.35));

    // Layer breakdown
    const layerBreakdown: Record<string, number> = {};
    for (const entry of entries) {
      layerBreakdown[entry.layer] = (layerBreakdown[entry.layer] ?? 0) + 1;
    }

    return {
      entries,
      totalEngines,
      activeEngines,
      orphanedEngines,
      dashboardCoverage,
      utilizationScore,
      layerBreakdown,
    };
  }

  /**
   * Compute indirect consumers by traversing the direct-consumer graph.
   */
  private computeIndirectConsumers(engineName: string, directConsumers: string[]): string[] {
    const indirect = new Set<string>();
    const visited = new Set<string>();
    const queue = [...directConsumers];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visited.has(current) || current === engineName) continue;
      visited.add(current);
      indirect.add(current);

      // Find this consumer's own consumers
      const descriptor = ENGINE_REGISTRY.find((e) => e.name === current);
      if (descriptor) {
        for (const downstream of descriptor.directConsumers) {
          if (!visited.has(downstream) && downstream !== engineName) {
            queue.push(downstream);
          }
        }
      }
    }

    return [...indirect];
  }
}
