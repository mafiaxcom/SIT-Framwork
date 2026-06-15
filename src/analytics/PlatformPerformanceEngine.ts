// ============================================================
// src/analytics/PlatformPerformanceEngine.ts
//
// WR-6.1 Workstream D: Performance & Scalability Audit.
//
// Simulates loads of 10, 100, 1,000, and 10,000 sessions
// and evaluates execution complexity, memory growth projections,
// analytics fan-out, and recomputation hotspots.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Deterministic — same input always same output
//   3. Null-safe — handles empty data gracefully
// ============================================================

// ============================================================
// Types
// ============================================================

export interface LoadSimulationResult {
  /** Session count for this simulation tier. */
  sessionCount: number;
  /** Estimated execution time in milliseconds. */
  estimatedExecutionMs: number;
  /** Estimated memory usage in MB. */
  estimatedMemoryMb: number;
  /** Complexity class (O notation). */
  complexityClass: string;
  /** Analytics fan-out factor — how many engines each session triggers. */
  fanOutFactor: number;
  /** Recomputation multiplier — how many times the same data is recomputed. */
  recomputationMultiplier: number;
  /** Whether this tier is within acceptable limits. */
  withinLimits: boolean;
}

export interface RecomputationHotspot {
  /** Engine name that is a recomputation hotspot. */
  engineName: string;
  /** How many times this engine's output is recomputed per run. */
  recomputeCount: number;
  /** Whether this hotspot has been identified for optimization. */
  flagged: boolean;
  /** Suggested optimization. */
  suggestion: string;
}

export interface PerformanceReadinessReport {
  simulations: LoadSimulationResult[];
  recomputationHotspots: RecomputationHotspot[];
  /** Maximum recommended sessions before performance degrades. */
  maxRecommendedSessions: number;
  /** Memory growth projection (MB per 1000 sessions). */
  memoryGrowthRateMbPer1000: number;
  /** Overall performance readiness tier. */
  readinessTier: 'READY' | 'WARNING' | 'NOT_READY';
  /** Composite performance score (0-100). */
  performanceScore: number;
}

// ============================================================
// Performance model constants
//
// Based on analysis of engine complexity:
// - Evidence layer: O(n) per session
// - Intelligence layer: O(n log n)
// - Verification layer: O(n)
// - Research layer: O(n) with cohort grouping
// - Knowledge layer: O(n) with graph traversal
// - Organizational Intelligence: O(n) with aggregation
// ============================================================

interface EngineCostModel {
  name: string;
  perSessionComplexity: 'O(1)' | 'O(log n)' | 'O(n)' | 'O(n log n)' | 'O(n^2)';
  baseTimeMs: number;   // Base time for first session
  perSessionTimeMs: number; // Additional time per session
  memoryPerSessionKb: number;
  recomputeOnNewSession: boolean;
  fanOutEngines: string[];
}

const ENGINE_COST_MODELS: EngineCostModel[] = [
  { name: 'EvidenceWarehouse', perSessionComplexity: 'O(n)', baseTimeMs: 0.5, perSessionTimeMs: 0.1, memoryPerSessionKb: 2.5, recomputeOnNewSession: false, fanOutEngines: ['InsightsEngine', 'PatternDetector'] },
  { name: 'EvidenceTraceEngine', perSessionComplexity: 'O(n)', baseTimeMs: 0.3, perSessionTimeMs: 0.08, memoryPerSessionKb: 1.5, recomputeOnNewSession: false, fanOutEngines: ['InsightProvenanceEngine'] },
  { name: 'AnalyticsEngine', perSessionComplexity: 'O(n)', baseTimeMs: 1.0, perSessionTimeMs: 0.2, memoryPerSessionKb: 3.0, recomputeOnNewSession: true, fanOutEngines: ['TrendAnalyzer', 'BenchmarkEngine', 'SessionArchetypeEngine', 'WorkflowPathAnalytics', 'ProgressionCurveEngine', 'TraderProgressionAnalytics', 'MentorAlignmentEngine'] },
  { name: 'TrendAnalyzer', perSessionComplexity: 'O(n log n)', baseTimeMs: 0.8, perSessionTimeMs: 0.3, memoryPerSessionKb: 4.0, recomputeOnNewSession: true, fanOutEngines: ['InsightTrendAnalyzer'] },
  { name: 'BenchmarkEngine', perSessionComplexity: 'O(n)', baseTimeMs: 0.4, perSessionTimeMs: 0.1, memoryPerSessionKb: 1.0, recomputeOnNewSession: false, fanOutEngines: [] },
  { name: 'InsightsEngine', perSessionComplexity: 'O(n log n)', baseTimeMs: 1.2, perSessionTimeMs: 0.4, memoryPerSessionKb: 5.0, recomputeOnNewSession: true, fanOutEngines: ['CoachingInsightGenerator', 'WorkflowInsightEngine'] },
  { name: 'PatternDetector', perSessionComplexity: 'O(n^2)', baseTimeMs: 0.6, perSessionTimeMs: 0.5, memoryPerSessionKb: 6.0, recomputeOnNewSession: true, fanOutEngines: ['InsightsEngine'] },
  { name: 'CoachingInsightGenerator', perSessionComplexity: 'O(n)', baseTimeMs: 0.5, perSessionTimeMs: 0.15, memoryPerSessionKb: 2.0, recomputeOnNewSession: true, fanOutEngines: [] },
  { name: 'WorkflowInsightEngine', perSessionComplexity: 'O(n)', baseTimeMs: 0.4, perSessionTimeMs: 0.12, memoryPerSessionKb: 1.5, recomputeOnNewSession: true, fanOutEngines: [] },
  { name: 'InsightTrendAnalyzer', perSessionComplexity: 'O(n log n)', baseTimeMs: 0.7, perSessionTimeMs: 0.25, memoryPerSessionKb: 3.5, recomputeOnNewSession: true, fanOutEngines: [] },
  { name: 'SessionArchetypeEngine', perSessionComplexity: 'O(n)', baseTimeMs: 0.3, perSessionTimeMs: 0.1, memoryPerSessionKb: 2.0, recomputeOnNewSession: true, fanOutEngines: ['ArchetypeStabilityEngine', 'PopulationObservatory'] },
  { name: 'KnowledgeGraphEngine', perSessionComplexity: 'O(n log n)', baseTimeMs: 1.5, perSessionTimeMs: 0.5, memoryPerSessionKb: 8.0, recomputeOnNewSession: true, fanOutEngines: ['KnowledgeEvolutionEngine', 'KnowledgeConflictEngine'] },
  { name: 'InstitutionalMemoryEngine', perSessionComplexity: 'O(n)', baseTimeMs: 0.8, perSessionTimeMs: 0.2, memoryPerSessionKb: 4.0, recomputeOnNewSession: true, fanOutEngines: ['KnowledgeConflictEngine'] },
  { name: 'PlatformMaturityEngine', perSessionComplexity: 'O(n)', baseTimeMs: 1.0, perSessionTimeMs: 0.3, memoryPerSessionKb: 2.0, recomputeOnNewSession: true, fanOutEngines: [] },
  { name: 'LongitudinalResearchEngine', perSessionComplexity: 'O(n)', baseTimeMs: 1.2, perSessionTimeMs: 0.35, memoryPerSessionKb: 3.0, recomputeOnNewSession: true, fanOutEngines: [] },
  { name: 'OrganizationalIntelligenceEngine', perSessionComplexity: 'O(n)', baseTimeMs: 0.6, perSessionTimeMs: 0.15, memoryPerSessionKb: 2.5, recomputeOnNewSession: true, fanOutEngines: [] },
  { name: 'MetaLearningIntegrityEngine', perSessionComplexity: 'O(n)', baseTimeMs: 0.4, perSessionTimeMs: 0.1, memoryPerSessionKb: 1.5, recomputeOnNewSession: true, fanOutEngines: [] },
];

const ACCEPTABLE_EXECUTION_MS = 5000; // 5 seconds max
const ACCEPTABLE_MEMORY_MB = 500;    // 500 MB max
const SESSION_TIERS = [10, 100, 1000, 10000];

// ============================================================
// PlatformPerformanceEngine
// ============================================================

export class PlatformPerformanceEngine {
  /**
   * Simulate performance across session tiers.
   *
   * @returns PerformanceReadinessReport
   */
  simulate(): PerformanceReadinessReport {
    const simulations: LoadSimulationResult[] = SESSION_TIERS.map((count) =>
      this.simulateTier(count),
    );

    const recomputationHotspots = this.identifyHotspots();

    // Max recommended sessions: find highest tier within limits
    const maxTier = [...simulations].reverse().find((s) => s.withinLimits);
    const maxRecommendedSessions = maxTier?.sessionCount ?? SESSION_TIERS[0];

    // Memory growth rate per 1000 sessions
    const memAt1000 = simulations.find((s) => s.sessionCount === 1000)?.estimatedMemoryMb ?? 0;
    const memAt10 = simulations.find((s) => s.sessionCount === 10)?.estimatedMemoryMb ?? 0;
    const memoryGrowthRateMbPer1000 = memAt1000 > 0 && memAt10 > 0
      ? Math.round(((memAt1000 - memAt10) / (1000 - 10)) * 1000 * 10) / 10
      : 0;

    // Overall readiness
    const allWithinLimits = simulations.every((s) => s.withinLimits);
    const warningsCount = simulations.filter((s) => !s.withinLimits).length;
    const hotspotCount = recomputationHotspots.filter((h) => h.flagged).length;

    let readinessTier: 'READY' | 'WARNING' | 'NOT_READY';
    if (allWithinLimits && hotspotCount === 0) {
      readinessTier = 'READY';
    } else if (warningsCount <= 1 && hotspotCount <= 2) {
      readinessTier = 'WARNING';
    } else {
      readinessTier = 'NOT_READY';
    }

    // Performance score
    const execScore = simulations.reduce((min, s) => {
      const ratio = s.estimatedExecutionMs / ACCEPTABLE_EXECUTION_MS;
      return Math.min(min, ratio > 1 ? Math.max(0, 100 - (ratio - 1) * 50) : 100);
    }, 100);

    const memScore = simulations.reduce((min, s) => {
      const ratio = s.estimatedMemoryMb / ACCEPTABLE_MEMORY_MB;
      return Math.min(min, ratio > 1 ? Math.max(0, 100 - (ratio - 1) * 50) : 100);
    }, 100);

    const hotspotPenalty = Math.min(30, hotspotCount * 5);
    const performanceScore = Math.max(0, Math.round((execScore * 0.5 + memScore * 0.5) - hotspotPenalty));

    return {
      simulations,
      recomputationHotspots,
      maxRecommendedSessions,
      memoryGrowthRateMbPer1000,
      readinessTier,
      performanceScore,
    };
  }

  private simulateTier(sessionCount: number): LoadSimulationResult {
    let totalTimeMs = 0;
    let totalMemoryKb = 0;
    let totalFanOut = 0;
    let recomputeMultiplier = 0;

    for (const engine of ENGINE_COST_MODELS) {
      const timeMs = engine.baseTimeMs + engine.perSessionTimeMs * sessionCount;
      const memoryKb = engine.memoryPerSessionKb * sessionCount;

      totalTimeMs += timeMs;
      totalMemoryKb += memoryKb;

      if (engine.recomputeOnNewSession) {
        // Every new session triggers recomputation for all previous sessions
        recomputeMultiplier += sessionCount > 1 ? sessionCount * 0.1 : 1;
      }

      // Fan-out: each engine triggers downstream engines
      if (engine.fanOutEngines.length > 0) {
        totalFanOut += engine.fanOutEngines.length;
      }
    }

    const estimatedExecutionMs = Math.round(totalTimeMs * 100) / 100;
    const estimatedMemoryMb = Math.round((totalMemoryKb / 1024) * 100) / 100;
    const fanOutFactor = Math.round((totalFanOut / ENGINE_COST_MODELS.length) * 100) / 100;

    // Complexity class based on the dominant (most expensive) engine
    const dominantEngine = [...ENGINE_COST_MODELS].sort(
      (a, b) => (b.perSessionTimeMs - a.perSessionTimeMs),
    )[0];
    const complexityClass = dominantEngine?.perSessionComplexity ?? 'O(n)';

    const withinLimits =
      estimatedExecutionMs <= ACCEPTABLE_EXECUTION_MS &&
      estimatedMemoryMb <= ACCEPTABLE_MEMORY_MB;

    return {
      sessionCount,
      estimatedExecutionMs,
      estimatedMemoryMb,
      complexityClass,
      fanOutFactor,
      recomputationMultiplier: Math.round(recomputeMultiplier * 100) / 100,
      withinLimits,
    };
  }

  private identifyHotspots(): RecomputationHotspot[] {
    const hotspots: RecomputationHotspot[] = [];

    // PatternDetector is O(n^2) — always flagged
    const patternDetector = ENGINE_COST_MODELS.find((e) => e.name === 'PatternDetector');
    if (patternDetector) {
      hotspots.push({
        engineName: 'PatternDetector',
        recomputeCount: 10,
        flagged: true,
        suggestion: 'Consider caching pattern detection results or using incremental updates instead of full recomputation.',
      });
    }

    // KnowledgeGraphEngine has high memory per session
    const kgEngine = ENGINE_COST_MODELS.find((e) => e.name === 'KnowledgeGraphEngine');
    if (kgEngine) {
      hotspots.push({
        engineName: 'KnowledgeGraphEngine',
        recomputeCount: 8,
        flagged: true,
        suggestion: 'Graph rebuild per session — consider incremental graph updates or lazy evaluation.',
      });
    }

    // AnalyticsEngine triggers many downstream engines
    const analyticsEngine = ENGINE_COST_MODELS.find((e) => e.name === 'AnalyticsEngine');
    if (analyticsEngine) {
      hotspots.push({
        engineName: 'AnalyticsEngine',
        recomputeCount: analyticsEngine.fanOutEngines.length,
        flagged: analyticsEngine.fanOutEngines.length > 5,
        suggestion: analyticsEngine.fanOutEngines.length > 5
          ? 'High fan-out (triggers 7+ engines). Consider batching downstream computations.'
          : 'Monitor fan-out as platform grows.',
      });
    }

    // InsightsEngine has O(n log n) complexity + moderate fan-out
    const insightsEngine = ENGINE_COST_MODELS.find((e) => e.name === 'InsightsEngine');
    if (insightsEngine) {
      hotspots.push({
        engineName: 'InsightsEngine',
        recomputeCount: 5,
        flagged: false,
        suggestion: 'O(n log n) complexity is acceptable for current scale. Review at 10,000+ sessions.',
      });
    }

    return hotspots;
  }
}
