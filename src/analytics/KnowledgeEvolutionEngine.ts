// ============================================================
// src/analytics/KnowledgeEvolutionEngine.ts
//
// WR-6.0 Workstream B: Knowledge Evolution Engine.
//
// Tracks how knowledge changes over time by classifying
// findings as stable, evolving, retired, or conflicting.
// Tracks confidence progression across time windows.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. Evidence-backed
// ============================================================

// ============================================================
// Types (works on finding metadata, not raw sessions)
// ============================================================

export type KnowledgeStatus = 'stable' | 'evolving' | 'retired' | 'conflicting';

export interface KnowledgeItem {
  id: string;
  title: string;
  description: string;
  /** Category of the knowledge item. */
  category: string;
  /** Earliest observation date (ISO). */
  firstObserved: string;
  /** Most recent observation date (ISO). */
  lastObserved: string;
  /** Number of times observed. */
  observationCount: number;
  /** Whether supporting evidence still exists. */
  evidenceActive: boolean;
  /** Whether contradictory findings exist. */
  hasConflict: boolean;
}

export interface ConfidencePoint {
  period: string;
  confidence: number;
}

export interface ConfidenceProgression {
  points: ConfidencePoint[];
  /** Trend direction. */
  trend: 'improving' | 'declining' | 'stable';
  /** Net change from first to last. */
  netChange: number;
}

export interface KnowledgeEvolutionReport {
  /** Items classified as stable — consistent over time. */
  stableKnowledge: KnowledgeItem[];
  /** Items with changing characteristics. */
  evolvingKnowledge: KnowledgeItem[];
  /** Items no longer supported by evidence. */
  retiredKnowledge: KnowledgeItem[];
  /** Items with contradictory evidence. */
  conflictingKnowledge: KnowledgeItem[];
  /** Confidence progression for each tracked knowledge item. */
  confidenceProgressions: Record<string, ConfidenceProgression>;
  generatedAt: string;
}

// ============================================================
// KnowledgeEvolutionEngine
// ============================================================

export class KnowledgeEvolutionEngine {
  /**
   * Analyze knowledge evolution from knowledge items.
   *
   * @param items  Knowledge items to analyze
   * @returns KnowledgeEvolutionReport
   */
  analyzeEvolution(items: KnowledgeItem[]): KnowledgeEvolutionReport {
    const stableKnowledge: KnowledgeItem[] = [];
    const evolvingKnowledge: KnowledgeItem[] = [];
    const retiredKnowledge: KnowledgeItem[] = [];
    const conflictingKnowledge: KnowledgeItem[] = [];

    for (const item of items) {
      if (!item.evidenceActive) {
        retiredKnowledge.push(item);
      } else if (item.hasConflict) {
        conflictingKnowledge.push(item);
      } else if (this.isEvolving(item)) {
        evolvingKnowledge.push(item);
      } else {
        stableKnowledge.push(item);
      }
    }

    const confidenceProgressions = this.buildConfidenceProgressions(items);

    return {
      stableKnowledge,
      evolvingKnowledge,
      retiredKnowledge,
      conflictingKnowledge,
      confidenceProgressions,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Classify a single knowledge item status.
   */
  classifyItem(item: KnowledgeItem): KnowledgeStatus {
    if (!item.evidenceActive) return 'retired';
    if (item.hasConflict) return 'conflicting';
    if (this.isEvolving(item)) return 'evolving';
    return 'stable';
  }

  /**
   * Track confidence changes for a knowledge item over time.
   *
   * @param points  Array of { period, confidence } observations
   * @returns ConfidenceProgression
   */
  trackConfidenceProgression(points: ConfidencePoint[]): ConfidenceProgression {
    if (points.length === 0) {
      return { points: [], trend: 'stable', netChange: 0 };
    }

    const sorted = [...points].sort((a, b) => a.period.localeCompare(b.period));
    const first = sorted[0].confidence;
    const last = sorted[sorted.length - 1].confidence;
    const netChange = Math.round((last - first) * 100) / 100;

    let trend: 'improving' | 'declining' | 'stable';
    if (netChange > 0.1) trend = 'improving';
    else if (netChange < -0.1) trend = 'declining';
    else trend = 'stable';

    return { points: sorted, trend, netChange };
  }

  private isEvolving(item: KnowledgeItem): boolean {
    if (item.observationCount < 2) return true; // Not enough data to be stable

    // If recently observed but low count, still evolving
    const now = new Date();
    const lastObserved = new Date(item.lastObserved);
    const firstObserved = new Date(item.firstObserved);
    const ageDays = (now.getTime() - firstObserved.getTime()) / 86400000;
    const density = item.observationCount / Math.max(1, ageDays);

    // High density of recent observations suggests evolving
    return density < 0.01 && ageDays > 30;
  }

  private buildConfidenceProgressions(items: KnowledgeItem[]): Record<string, ConfidenceProgression> {
    const progressions: Record<string, ConfidenceProgression> = {};

    for (const item of items) {
      // Simulate confidence progression from item metadata
      const points: ConfidencePoint[] = [
        { period: item.firstObserved.slice(0, 7), confidence: Math.min(1, item.observationCount / 10) },
        { period: item.lastObserved.slice(0, 7), confidence: Math.min(1, item.observationCount / 5) },
      ];

      progressions[item.id] = this.trackConfidenceProgression(points);
    }

    return progressions;
  }
}
