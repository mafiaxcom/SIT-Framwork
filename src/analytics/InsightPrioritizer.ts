// ============================================================
// src/analytics/InsightPrioritizer.ts
//
// WR-1.3 Deliverable 2: Insight Prioritizer.
//
// Sorts insights by significance with deterministic ordering.
//
// RULES:
//   WARNING > NOTICE > INFO
//   Same severity → alphabetical by title
//   Same severity + title → alphabetical by id
//
// DESIGN RULES:
//   1. Deterministic — same input always same order
//   2. Read-only — never modifies insight objects
//   3. Array is never empty → returns empty for empty input
// ============================================================

import type { WorkflowInsight, InsightSeverity } from './WorkflowInsightEngine';

// ============================================================
// Severity priority mapping
// ============================================================

const SEVERITY_RANK: Record<InsightSeverity, number> = {
  WARNING: 3,
  NOTICE: 2,
  INFO: 1,
};

// ============================================================
// InsightPrioritizer Class
// ============================================================

export class InsightPrioritizer {
  /**
   * Sort insights by significance.
   *
   * WARNING first, then NOTICE, then INFO.
   * Within the same severity, alphabetical by title.
   * Within the same title, alphabetical by id.
   *
   * @param insights  Array of WorkflowInsight to sort
   * @returns New sorted array (original unchanged)
   */
  prioritize(insights: WorkflowInsight[]): WorkflowInsight[] {
    if (insights.length === 0) {
      return [];
    }

    return [...insights].sort((a, b) => {
      // 1. Severity (WARNING > NOTICE > INFO)
      const severityDiff = SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
      if (severityDiff !== 0) return severityDiff;

      // 2. Title (alphabetical)
      const titleDiff = a.title.localeCompare(b.title);
      if (titleDiff !== 0) return titleDiff;

      // 3. Id (alphabetical, tiebreaker)
      return a.id.localeCompare(b.id);
    });
  }
}
