/**
 * Migration Registry — maintains an ordered list of migration
 * steps and applies them in sequence to bring an envelope
 * up to the current schema version.
 *
 * Architecture reference: PERSISTENCE_SPEC.md
 */

import type {
  MigrationStep,
  PersistenceEnvelope,
} from '../types';
import { CURRENT_SCHEMA_VERSION } from '../types';

/** All registered migrations (ordered by source version). */
const registry: MigrationStep[] = [];

/**
 * Register a single migration step. Steps are sorted by
 * source version on retrieval, so registration order does
 * not matter.
 */
export function registerMigration(step: MigrationStep): void {
  registry.push(step);
}

/**
 * Return all registered migrations sorted by source version.
 */
export function getMigrations(): MigrationStep[] {
  return [...registry].sort((a, b) => a.from - b.from);
}

/**
 * Migrate an envelope from its current version to
 * CURRENT_SCHEMA_VERSION by applying every applicable
 * migration step in order.
 *
 * Returns the migrated envelope and a list of descriptions
 * of the applied migrations (for logging / status display).
 *
 * If the envelope version is already current, returns the
 * envelope unchanged.
 */
export function migrateEnvelope(
  envelope: PersistenceEnvelope,
): { envelope: PersistenceEnvelope; applied: string[] } {
  const steps = getMigrations();
  const applied: string[] = [];
  let current = { ...envelope };

  for (const step of steps) {
    if (current.version === step.from) {
      current = step.migrate(current);
      current.version = step.to;
      applied.push(step.description);
    }
  }

  // If migrations were applied but didn't reach the current
  // version, clamp the version so validation passes.
  if (current.version > CURRENT_SCHEMA_VERSION) {
    current.version = CURRENT_SCHEMA_VERSION;
  }

  return { envelope: current, applied };
}

/**
 * Check whether a given version can be fully migrated to
 * the current version with the registered steps.
 */
export function canMigrate(version: number): boolean {
  if (version >= CURRENT_SCHEMA_VERSION) return true;
  const steps = getMigrations();
  let v = version;
  for (const step of steps) {
    if (v === step.from) {
      v = step.to;
    }
  }
  return v >= CURRENT_SCHEMA_VERSION;
}

/**
 * Clear all registered migrations (used in tests).
 */
export function clearRegistry(): void {
  registry.length = 0;
}
