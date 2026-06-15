// ============================================================
// src/analytics/LearningVelocityEngine.ts
//
// WR-6.0 Workstream A: Learning Velocity Engine.
//
// Measures the rate of knowledge acquisition across weekly,
// monthly, and quarterly windows. Tracks new pattern discovery,
// new knowledge creation, and institutional memory growth.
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

export interface VelocityMetric {
  window: 'week' | 'month' | 'quarter';
  /** Number of new patterns discovered in this window. */
  newPatternsDiscovered: number;
  /** Number of new knowledge items created. */
  newKnowledgeCreated: number;
  /** Growth in institutional memory (new memories). */
  memoryGrowth: number;
  /** Session count in this window. */
  sessionCount: number;
  /** Velocity score: composite of discovery, creation, and growth per session. */
  velocityScore: number;
}

export interface LearningVelocityReport {
  weeklyVelocity: VelocityMetric;
  monthlyVelocity: VelocityMetric;
  quarterlyVelocity: VelocityMetric;
  /** Overall learning velocity across all windows. */
  overallVelocity: number;
  /** New pattern discovery rate (patterns per session overall). */
  patternDiscoveryRate: number;
  /** Knowledge creation rate (knowledge items per session). */
  knowledgeCreationRate: number;
  /** Institutional memory growth rate. */
  memoryGrowthRate: number;
  generatedAt: string;
}

// ============================================================
// LearningVelocityEngine
// ============================================================

export class LearningVelocityEngine {
  /**
   * Compute learning velocity from sessions.
   *
   * @param sessions  All sessions ordered by time
   * @returns LearningVelocityReport
   */
  computeReport(sessions: RealitySession[]): LearningVelocityReport {
    if (sessions.length === 0) {
      return {
        weeklyVelocity: { window: 'week', newPatternsDiscovered: 0, newKnowledgeCreated: 0, memoryGrowth: 0, sessionCount: 0, velocityScore: 0 },
        monthlyVelocity: { window: 'month', newPatternsDiscovered: 0, newKnowledgeCreated: 0, memoryGrowth: 0, sessionCount: 0, velocityScore: 0 },
        quarterlyVelocity: { window: 'quarter', newPatternsDiscovered: 0, newKnowledgeCreated: 0, memoryGrowth: 0, sessionCount: 0, velocityScore: 0 },
        overallVelocity: 0,
        patternDiscoveryRate: 0,
        knowledgeCreationRate: 0,
        memoryGrowthRate: 0,
        generatedAt: new Date().toISOString(),
      };
    }

    const weeklyVelocity = this.computeVelocityMetric(sessions, 'week');
    const monthlyVelocity = this.computeVelocityMetric(sessions, 'month');
    const quarterlyVelocity = this.computeVelocityMetric(sessions, 'quarter');

    const totalSessions = sessions.length;
    const totalPatterns = weeklyVelocity.newPatternsDiscovered + monthlyVelocity.newPatternsDiscovered + quarterlyVelocity.newPatternsDiscovered;
    const totalKnowledge = weeklyVelocity.newKnowledgeCreated + monthlyVelocity.newKnowledgeCreated + quarterlyVelocity.newKnowledgeCreated;
    const totalMemoryGrowth = weeklyVelocity.memoryGrowth + monthlyVelocity.memoryGrowth + quarterlyVelocity.memoryGrowth;

    const overallVelocity = Math.round(((weeklyVelocity.velocityScore + monthlyVelocity.velocityScore + quarterlyVelocity.velocityScore) / 3) * 100) / 100;
    const patternDiscoveryRate = totalSessions > 0 ? Math.round((totalPatterns / totalSessions) * 100) / 100 : 0;
    const knowledgeCreationRate = totalSessions > 0 ? Math.round((totalKnowledge / totalSessions) * 100) / 100 : 0;
    const memoryGrowthRate = totalSessions > 0 ? Math.round((totalMemoryGrowth / totalSessions) * 100) / 100 : 0;

    return {
      weeklyVelocity,
      monthlyVelocity,
      quarterlyVelocity,
      overallVelocity,
      patternDiscoveryRate,
      knowledgeCreationRate,
      memoryGrowthRate,
      generatedAt: new Date().toISOString(),
    };
  }

  private computeVelocityMetric(sessions: RealitySession[], window: 'week' | 'month' | 'quarter'): VelocityMetric {
    const buckets = this.bucketSessions(sessions, window);

    let totalNewPatterns = 0;
    let totalNewKnowledge = 0;
    let totalMemoryGrowth = 0;
    let totalSessions = 0;

    for (const [, bucketSessions] of buckets) {
      const patterns = this.discoverNewPatterns(bucketSessions);
      const knowledge = this.createKnowledgeItems(bucketSessions);
      const memoryGrowth = this.computeMemoryGrowth(bucketSessions);

      totalNewPatterns += patterns;
      totalNewKnowledge += knowledge;
      totalMemoryGrowth += memoryGrowth;
      totalSessions += bucketSessions.length;
    }

    const velocityScore = totalSessions > 0
      ? Math.round(((totalNewPatterns + totalNewKnowledge + totalMemoryGrowth) / totalSessions) * 100) / 100
      : 0;

    return {
      window,
      newPatternsDiscovered: totalNewPatterns,
      newKnowledgeCreated: totalNewKnowledge,
      memoryGrowth: totalMemoryGrowth,
      sessionCount: totalSessions,
      velocityScore,
    };
  }

  private discoverNewPatterns(sessions: RealitySession[]): number {
    let count = 0;
    const seenPatterns = new Set<string>();

    for (const s of sessions) {
      if (s.topDownAnalysis === null) {
        const key = 'missing_analysis';
        if (!seenPatterns.has(key)) { seenPatterns.add(key); count++; }
      }
      if (s.entrySequence !== null && !s.entrySequence.entryConfirmed) {
        const key = 'failed_entry';
        if (!seenPatterns.has(key)) { seenPatterns.add(key); count++; }
      }
      if (s.sessionReview !== null && s.sessionReview.processAdherenceScore >= 70) {
        const key = 'high_adherence';
        if (!seenPatterns.has(key)) { seenPatterns.add(key); count++; }
      }
      if (s.waitingState !== null && s.waitingState.observations.length > 5) {
        const key = 'extended_wait';
        if (!seenPatterns.has(key)) { seenPatterns.add(key); count++; }
      }
    }

    return count;
  }

  private createKnowledgeItems(sessions: RealitySession[]): number {
    let count = 0;
    const seenItems = new Set<string>();

    for (const s of sessions) {
      if (s.sessionReview !== null) {
        const key = `review_${s.id}`;
        if (!seenItems.has(key)) { seenItems.add(key); count++; }
      }
      if (s.topDownAnalysis !== null && s.topDownAnalysis.overallConfidence === 'HIGH') {
        const key = `high_conf_analysis_${s.id}`;
        if (!seenItems.has(key)) { seenItems.add(key); count++; }
      }
    }

    return count;
  }

  private computeMemoryGrowth(sessions: RealitySession[]): number {
    // Measure memory growth by counting unique session data contributions
    const uniqueArchetypes = new Set<string>();
    const uniqueStages = new Set<string>();

    for (const s of sessions) {
      const completed = s.sessionReview !== null ? 1 : 0;
      if (completed > 0) {
        uniqueArchetypes.add(`completed_${s.id}`);
      }
      if (s.topDownAnalysis !== null) uniqueStages.add('planning');
      if (s.waitingState !== null) uniqueStages.add('waiting');
      if (s.entrySequence !== null) uniqueStages.add('execution');
      if (s.tradeManagement !== null) uniqueStages.add('management');
      if (s.sessionReview !== null) uniqueStages.add('review');
    }

    return uniqueArchetypes.size + uniqueStages.size;
  }

  private bucketSessions(
    sessions: RealitySession[],
    window: 'week' | 'month' | 'quarter',
  ): Map<string, RealitySession[]> {
    const buckets = new Map<string, RealitySession[]>();

    for (const s of sessions) {
      const key = this.getBucketKey(s.createdAt, window);
      const list = buckets.get(key);
      if (list) {
        list.push(s);
      } else {
        buckets.set(key, [s]);
      }
    }

    return buckets;
  }

  private getBucketKey(date: Date, window: 'week' | 'month' | 'quarter'): string {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const week = this.getWeekNumber(d);

    switch (window) {
      case 'week':
        return `${year}-W${String(week).padStart(2, '0')}`;
      case 'month':
        return `${year}-${String(month).padStart(2, '0')}`;
      case 'quarter':
        const q = Math.ceil(month / 3);
        return `${year}-Q${q}`;
    }
  }

  private getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  }
}
