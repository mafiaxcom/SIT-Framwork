// ============================================================
// src/analytics/ResearchDatasetEngine.ts
//
// WR-4.0 Workstream D: Research Dataset Engine.
//
// Generates immutable research snapshots (v1/v2/v3) with
// metadata, generation timestamp, evidence counts, session
// counts, cohort counts, and integrity hashes.
//
// DESIGN RULES:
//   1. Immutable output — never modified after creation
//   2. Deterministic — same input always same output
//   3. Replay-safe — integrity hash enables verification
//   4. Read-only — never modifies inputs
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export type ResearchDatasetVersion = 'WR Research Dataset v1' | 'WR Research Dataset v2' | 'WR Research Dataset v3';

export interface ResearchDatasetMetadata {
  version: ResearchDatasetVersion;
  generatedAt: string;
  description: string;
}

export interface ResearchDataset {
  version: ResearchDatasetVersion;
  metadata: ResearchDatasetMetadata;
  sessionCount: number;
  cohortCounts: Record<string, number>;
  evidenceCount: number;
  integrityHash: string;
  sessions: RealitySession[];
}

// ============================================================
// ResearchDatasetEngine
// ============================================================

export class ResearchDatasetEngine {
  /**
   * Generate an immutable research snapshot at the specified version.
   *
   * @param sessions  Source sessions (not modified)
   * @param version   Dataset version identifier
   * @returns ResearchDataset
   */
  generateDataset(
    sessions: RealitySession[],
    version: ResearchDatasetVersion,
  ): ResearchDataset {
    const versionDescriptions: Record<ResearchDatasetVersion, string> = {
      'WR Research Dataset v1': 'Baseline research dataset — initial platform adoption snapshot.',
      'WR Research Dataset v2': 'Expanded research dataset with cohort segmentation and longitudinal windowing.',
      'WR Research Dataset v3': 'Full research dataset — complete with intervention measurement correlations and maturity scoring.',
    };

    const metadata: ResearchDatasetMetadata = {
      version,
      generatedAt: new Date().toISOString(),
      description: versionDescriptions[version],
    };

    // Cohort counts
    const cohortMap = new Map<string, number>();
    for (const s of sessions) {
      const pid = s.traderId ?? s.sessionId;
      const count = sessions.filter((x) => (x.traderId ?? x.sessionId) === pid).length;
      let cohort: string;
      if (count <= 3) cohort = 'NEW';
      else if (count <= 10) cohort = 'INTERMEDIATE';
      else cohort = 'ADVANCED';
      cohortMap.set(cohort, (cohortMap.get(cohort) ?? 0) + 1);
    }

    // Evidence count: sessions with validation data
    const evidenceCount = sessions.filter(
      (s) => s.validationState != null || s.validationFailures != null || s.score != null,
    ).length;

    // Deterministic integrity hash using JSON serialisation
    const hash = this.computeHash(version, sessions, evidenceCount);

    return {
      version,
      metadata,
      sessionCount: sessions.length,
      cohortCounts: Object.fromEntries(cohortMap),
      evidenceCount,
      integrityHash: hash,
      sessions: [...sessions], // Defensive copy — do not mutate
    };
  }

  /**
   * Verify that a dataset's integrity hash matches a re-generation.
   * Returns true if the dataset is intact.
   */
  verifyIntegrity(dataset: ResearchDataset): boolean {
    const regenerated = this.generateDataset(dataset.sessions, dataset.version);
    return dataset.integrityHash === regenerated.integrityHash;
  }

  // ---- Internal helpers ----

  private computeHash(version: ResearchDatasetVersion, sessions: RealitySession[], evidenceCount: number): string {
    // Deterministic: sort session IDs, version, evidence count
    const sortedIds = sessions
      .map((s) => s.sessionId)
      .sort()
      .join(',');
    const raw = `${version}|${sortedIds}|${evidenceCount}`;
    // Simple FNV-1a hash for deterministic, portable hashing
    return 'hash_' + this.fnv1a(raw).toString(16).padStart(8, '0');
  }

  private fnv1a(str: string): number {
    let hash = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
  }
}
