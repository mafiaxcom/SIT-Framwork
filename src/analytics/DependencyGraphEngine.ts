// ============================================================
// src/analytics/DependencyGraphEngine.ts
//
// WR-6.1 Workstream B: Analytics Dependency Graph.
//
// Maps dependencies between layers:
//   Evidence → Intelligence → Verification → Research →
//   Knowledge → Meta-Learning
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Deterministic — same input always same output
//   3. Null-safe — handles empty data gracefully
// ============================================================

// ============================================================
// Types
// ============================================================

export interface GraphNode {
  id: string;
  name: string;
  layer: string;
  /** Number of incoming edges (dependents). */
  inDegree: number;
  /** Number of outgoing edges (dependencies). */
  outDegree: number;
}

export interface GraphEdge {
  from: string;
  to: string;
  /** Whether the edge crosses between layers. */
  crossLayer: boolean;
  fromLayer: string;
  toLayer: string;
}

export interface DependencyGraphReport {
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** Nodes with no incoming or outgoing edges. */
  isolatedComponents: string[];
  /** Dependency chains that appear more than once. */
  duplicateDependencyChains: string[][];
  /** Maximum chain depth across the graph. */
  maxDependencyDepth: number;
  /** Topological layer ordering. */
  layerOrder: string[];
  /** Cross-layer dependency count. */
  crossLayerEdgeCount: number;
  /** Circular dependency count (should be 0). */
  circularDependencyCount: number;
  /** Summary health metrics. */
  healthScore: number; // 0-100
}

// ============================================================
// Known layer dependencies (static registry — deterministic)
// ============================================================

interface DependencyDescriptor {
  /** Engine name. */
  engine: string;
  /** Layer this engine belongs to. */
  layer: string;
  /** Engines this engine directly depends on. */
  dependsOn: string[];
  /** Engines that depend on this engine. */
  dependedBy: string[];
}

const LAYER_HIERARCHY: string[] = [
  'evidence',
  'intelligence',
  'verification',
  'research',
  'knowledge',
  'organizational-intelligence',
  'deployment',
];

const LAYER_ORDER_MAP: Record<string, number> = {};
for (let i = 0; i < LAYER_HIERARCHY.length; i++) {
  LAYER_ORDER_MAP[LAYER_HIERARCHY[i]] = i;
}

const ENGINE_DEPENDENCIES: DependencyDescriptor[] = [
  // ── Evidence Layer ──
  { engine: 'EvidenceWarehouse', layer: 'evidence', dependsOn: [], dependedBy: ['InsightsEngine', 'PatternDetector', 'ReportBuilder', 'TrendAnalyzer'] },
  { engine: 'EvidenceTraceEngine', layer: 'evidence', dependsOn: ['EvidenceWarehouse'], dependedBy: ['InsightProvenanceEngine'] },

  // ── Intelligence Layer ──
  { engine: 'AnalyticsEngine', layer: 'intelligence', dependsOn: ['EvidenceWarehouse'], dependedBy: ['ReportBuilder', 'TrendAnalyzer', 'BenchmarkEngine'] },
  { engine: 'TrendAnalyzer', layer: 'intelligence', dependsOn: ['AnalyticsEngine', 'EvidenceWarehouse'], dependedBy: ['InsightTrendAnalyzer'] },
  { engine: 'BenchmarkEngine', layer: 'intelligence', dependsOn: ['AnalyticsEngine'], dependedBy: ['BenchmarkDatasetEngine'] },
  { engine: 'InsightsEngine', layer: 'intelligence', dependsOn: ['EvidenceWarehouse', 'PatternDetector'], dependedBy: ['CoachingInsightGenerator', 'WorkflowInsightEngine'] },
  { engine: 'PatternDetector', layer: 'intelligence', dependsOn: ['EvidenceWarehouse'], dependedBy: ['InsightsEngine'] },
  { engine: 'ReportBuilder', layer: 'intelligence', dependsOn: ['AnalyticsEngine', 'EvidenceWarehouse'], dependedBy: [] },
  { engine: 'CoachingInsightGenerator', layer: 'intelligence', dependsOn: ['InsightsEngine', 'InsightPrioritizer'], dependedBy: [] },
  { engine: 'WorkflowInsightEngine', layer: 'intelligence', dependsOn: ['InsightsEngine'], dependedBy: [] },
  { engine: 'InsightTrendAnalyzer', layer: 'intelligence', dependsOn: ['TrendAnalyzer'], dependedBy: [] },
  { engine: 'InsightPrioritizer', layer: 'intelligence', dependsOn: [], dependedBy: ['CoachingInsightGenerator'] },
  { engine: 'SessionArchetypeEngine', layer: 'intelligence', dependsOn: ['AnalyticsEngine'], dependedBy: ['ArchetypeStabilityEngine', 'PopulationObservatory'] },
  { engine: 'WorkflowPathAnalytics', layer: 'intelligence', dependsOn: ['AnalyticsEngine'], dependedBy: ['AdherenceOutcomeCorrelation'] },
  { engine: 'ProgressionCurveEngine', layer: 'intelligence', dependsOn: ['AnalyticsEngine'], dependedBy: ['ProgressionReliabilityEngine'] },
  { engine: 'SessionBenchmarkEngine', layer: 'intelligence', dependsOn: ['AnalyticsEngine'], dependedBy: ['BenchmarkDatasetEngine'] },
  { engine: 'TraderProgressionAnalytics', layer: 'intelligence', dependsOn: ['AnalyticsEngine'], dependedBy: [] },
  { engine: 'MentorAlignmentEngine', layer: 'intelligence', dependsOn: ['AnalyticsEngine'], dependedBy: [] },
  { engine: 'MentorStabilityAnalytics', layer: 'intelligence', dependsOn: ['AnalyticsEngine'], dependedBy: [] },
  { engine: 'InsightValidationEngine', layer: 'intelligence', dependsOn: [], dependedBy: ['InsightAccuracyEngine'] },
  { engine: 'InsightProvenanceEngine', layer: 'intelligence', dependsOn: ['EvidenceTraceEngine'], dependedBy: [] },
  { engine: 'AnalyticsReplayEngine', layer: 'intelligence', dependsOn: ['EvidenceWarehouse'], dependedBy: [] },
  { engine: 'PopulationObservatory', layer: 'intelligence', dependsOn: ['SessionArchetypeEngine'], dependedBy: [] },

  // ── Verification Layer ──
  { engine: 'PractitionerValidationEngine', layer: 'verification', dependsOn: ['InsightValidationEngine'], dependedBy: [] },
  { engine: 'InsightAccuracyEngine', layer: 'verification', dependsOn: ['InsightValidationEngine'], dependedBy: [] },
  { engine: 'ArchetypeStabilityEngine', layer: 'verification', dependsOn: ['SessionArchetypeEngine'], dependedBy: [] },
  { engine: 'ProgressionReliabilityEngine', layer: 'verification', dependsOn: ['ProgressionCurveEngine', 'EvidenceTraceEngine'], dependedBy: [] },
  { engine: 'BenchmarkDatasetEngine', layer: 'verification', dependsOn: ['BenchmarkEngine', 'SessionBenchmarkEngine'], dependedBy: [] },

  // ── Research Layer ──
  { engine: 'LongitudinalResearchEngine', layer: 'research', dependsOn: ['AnalyticsEngine', 'EvidenceWarehouse'], dependedBy: [] },
  { engine: 'CohortEffectivenessEngine', layer: 'research', dependsOn: ['SessionArchetypeEngine'], dependedBy: [] },
  { engine: 'InterventionMeasurementEngine', layer: 'research', dependsOn: ['LongitudinalResearchEngine', 'CohortEffectivenessEngine'], dependedBy: [] },
  { engine: 'ResearchDatasetEngine', layer: 'research', dependsOn: ['BenchmarkDatasetEngine', 'EvidenceWarehouse'], dependedBy: [] },
  { engine: 'PlatformMaturityEngine', layer: 'research', dependsOn: ['AnalyticsEngine', 'EvidenceWarehouse'], dependedBy: [] },
  { engine: 'AdherenceOutcomeCorrelation', layer: 'research', dependsOn: ['WorkflowPathAnalytics', 'AnalyticsEngine'], dependedBy: [] },
  { engine: 'ProcessAdherenceAnalytics', layer: 'research', dependsOn: ['AnalyticsEngine'], dependedBy: [] },
  { engine: 'SessionOutcomeAnalytics', layer: 'research', dependsOn: ['AnalyticsEngine'], dependedBy: [] },
  { engine: 'ValidationFailureAnalytics', layer: 'research', dependsOn: ['AnalyticsEngine'], dependedBy: [] },
  { engine: 'ValidatorMetrics', layer: 'research', dependsOn: ['AnalyticsEngine'], dependedBy: [] },
  { engine: 'WaitingDisciplineAnalytics', layer: 'research', dependsOn: ['AnalyticsEngine'], dependedBy: [] },
  { engine: 'EntryQualityAnalytics', layer: 'research', dependsOn: ['AnalyticsEngine'], dependedBy: [] },
  { engine: 'WorkflowMetrics', layer: 'research', dependsOn: ['AnalyticsEngine'], dependedBy: [] },

  // ── Knowledge Layer ──
  { engine: 'KnowledgeGraphEngine', layer: 'knowledge', dependsOn: ['InsightsEngine', 'AnalyticsEngine'], dependedBy: [] },
  { engine: 'InstitutionalMemoryEngine', layer: 'knowledge', dependsOn: ['PatternDetector', 'EvidenceWarehouse'], dependedBy: [] },
  { engine: 'PatternPersistenceEngine', layer: 'knowledge', dependsOn: ['PatternDetector'], dependedBy: [] },
  { engine: 'ResearchKnowledgeBase', layer: 'knowledge', dependsOn: ['CoachingInsightGenerator', 'InsightsEngine'], dependedBy: [] },
  { engine: 'KnowledgeIntegrityEngine', layer: 'knowledge', dependsOn: ['KnowledgeGraphEngine', 'EvidenceWarehouse'], dependedBy: ['MetaLearningIntegrityEngine'] },

  // ── Organizational Intelligence Layer ──
  { engine: 'LearningVelocityEngine', layer: 'organizational-intelligence', dependsOn: ['AnalyticsEngine'], dependedBy: [] },
  { engine: 'KnowledgeEvolutionEngine', layer: 'organizational-intelligence', dependsOn: ['KnowledgeGraphEngine'], dependedBy: [] },
  { engine: 'OrganizationalIntelligenceEngine', layer: 'organizational-intelligence', dependsOn: ['AnalyticsEngine', 'EvidenceWarehouse'], dependedBy: [] },
  { engine: 'KnowledgeConflictEngine', layer: 'organizational-intelligence', dependsOn: ['KnowledgeGraphEngine', 'InstitutionalMemoryEngine'], dependedBy: [] },
  { engine: 'MetaLearningIntegrityEngine', layer: 'organizational-intelligence', dependsOn: ['KnowledgeIntegrityEngine', 'EvidenceTraceEngine'], dependedBy: [] },

  // ── Deployment Layer (WR-6.1) ──
  { engine: 'PlatformInventoryEngine', layer: 'deployment', dependsOn: [], dependedBy: ['DeploymentReadinessDashboard'] },
  { engine: 'DependencyGraphEngine', layer: 'deployment', dependsOn: [], dependedBy: ['DeploymentReadinessDashboard'] },
  { engine: 'DashboardConsolidationEngine', layer: 'deployment', dependsOn: [], dependedBy: ['DeploymentReadinessDashboard'] },
  { engine: 'PlatformPerformanceEngine', layer: 'deployment', dependsOn: [], dependedBy: ['DeploymentReadinessDashboard'] },
  { engine: 'FutureRoadmapEngine', layer: 'deployment', dependsOn: ['PlatformInventoryEngine', 'DependencyGraphEngine', 'DashboardConsolidationEngine'], dependedBy: ['DeploymentReadinessDashboard'] },
];

// ============================================================
// DependencyGraphEngine
// ============================================================

export class DependencyGraphEngine {
  /**
   * Build a complete dependency graph of all analytics engines.
   *
   * @returns DependencyGraphReport
   */
  analyze(): DependencyGraphReport {
    const nodeMap = new Map<string, GraphNode>();
    const edges: GraphEdge[] = [];
    const edgeSet = new Set<string>();

    // Build all nodes with degree counts
    for (const dep of ENGINE_DEPENDENCIES) {
      nodeMap.set(dep.engine, {
        id: dep.engine,
        name: dep.engine,
        layer: dep.layer,
        inDegree: dep.dependedBy.length,
        outDegree: dep.dependsOn.length,
      });
    }

    // Build all edges
    for (const dep of ENGINE_DEPENDENCIES) {
      for (const dependency of dep.dependsOn) {
        const fromNode = nodeMap.get(dependency);
        const toNode = nodeMap.get(dep.engine);
        if (!fromNode || !toNode) continue;

        const edgeKey = `${dependency}→${dep.engine}`;
        if (edgeSet.has(edgeKey)) continue;
        edgeSet.add(edgeKey);

        edges.push({
          from: dependency,
          to: dep.engine,
          crossLayer: fromNode.layer !== toNode.layer,
          fromLayer: fromNode.layer,
          toLayer: toNode.layer,
        });
      }
    }

    // Isolated components: nodes with 0 in-degree and 0 out-degree
    const isolatedComponents = [...nodeMap.values()]
      .filter((n) => n.inDegree === 0 && n.outDegree === 0)
      .map((n) => n.name);

    // Duplicate dependency chains — chains that appear more than once
    const duplicateDependencyChains = this.findDuplicateChains(ENGINE_DEPENDENCIES);

    // Max dependency depth (longest chain)
    const maxDependencyDepth = this.computeMaxDepth(ENGINE_DEPENDENCIES);

    // Cross-layer edge count
    const crossLayerEdgeCount = edges.filter((e) => e.crossLayer).length;

    // Circular dependency check
    const circularDependencyCount = this.detectCircularDependencies(ENGINE_DEPENDENCIES);

    // Layer ordering based on hierarchy
    const layerOrder = [...LAYER_HIERARCHY];

    // Health score: composite of layer integrity, isolation, circular deps
    const totalEngines = ENGINE_DEPENDENCIES.length;
    const isolationPenalty = totalEngines > 0 ? (isolatedComponents.length / totalEngines) * 30 : 0;
    const circularPenalty = circularDependencyCount * 20;
    const crossLayerScore = totalEngines > 0
      ? Math.min(30, (crossLayerEdgeCount / edges.length) * 30)
      : 0;
    const healthScore = Math.max(0, Math.min(100,
      Math.round(100 - isolationPenalty - circularPenalty - (30 - crossLayerScore)),
    ));

    return {
      nodes: [...nodeMap.values()],
      edges,
      isolatedComponents,
      duplicateDependencyChains,
      maxDependencyDepth,
      layerOrder,
      crossLayerEdgeCount,
      circularDependencyCount,
      healthScore,
    };
  }

  /**
   * Find duplicate dependency chains (same chain appearing in multiple engines).
   */
  private findDuplicateChains(deps: DependencyDescriptor[]): string[][] {
    const chainMap = new Map<string, string[]>();

    for (const dep of deps) {
      if (dep.dependsOn.length === 0) continue;
      const sorted = [...dep.dependsOn].sort();
      const key = sorted.join('→');
      if (!chainMap.has(key)) {
        chainMap.set(key, []);
      }
      chainMap.get(key)!.push(dep.engine);
    }

    // Return chains shared by multiple engines
    const duplicates: string[][] = [];
    for (const [, engines] of chainMap) {
      if (engines.length >= 2) {
        duplicates.push(engines);
      }
    }

    return duplicates;
  }

  /**
   * Compute maximum dependency depth (longest chain from leaf to root).
   */
  private computeMaxDepth(deps: DependencyDescriptor[]): number {
    const depthMap = new Map<string, number>();
    const nameToDep = new Map<string, DependencyDescriptor>();
    for (const d of deps) {
      nameToDep.set(d.engine, d);
    }

    function computeDepth(engineName: string): number {
      if (depthMap.has(engineName)) return depthMap.get(engineName)!;

      const dep = nameToDep.get(engineName);
      if (!dep || dep.dependsOn.length === 0) {
        depthMap.set(engineName, 0);
        return 0;
      }

      let maxDepth = 0;
      for (const dependency of dep.dependsOn) {
        maxDepth = Math.max(maxDepth, computeDepth(dependency) + 1);
      }

      depthMap.set(engineName, maxDepth);
      return maxDepth;
    }

    let overallMax = 0;
    for (const dep of deps) {
      overallMax = Math.max(overallMax, computeDepth(dep.engine));
    }

    return overallMax;
  }

  /**
   * Detect circular dependencies using DFS.
   */
  private detectCircularDependencies(deps: DependencyDescriptor[]): number {
    const adjList = new Map<string, string[]>();
    for (const dep of deps) {
      adjList.set(dep.engine, dep.dependsOn);
    }

    const visited = new Set<string>();
    const recursionStack = new Set<string>();
    let circularCount = 0;

    function dfs(node: string): void {
      visited.add(node);
      recursionStack.add(node);

      const neighbors = adjList.get(node) ?? [];
      for (const neighbor of neighbors) {
        if (!adjList.has(neighbor)) continue;
        if (!visited.has(neighbor)) {
          dfs(neighbor);
        } else if (recursionStack.has(neighbor)) {
          circularCount++;
        }
      }

      recursionStack.delete(node);
    }

    for (const dep of deps) {
      if (!visited.has(dep.engine)) {
        dfs(dep.engine);
      }
    }

    return circularCount;
  }
}
