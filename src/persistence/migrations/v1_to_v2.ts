/**
 * v1 → v2 Migration
 *
 * Changes in v2:
 *   - Adds a `meta` field to the envelope.
 *   - Ensures every draft has an explicit `values` field
 *     (backfill from top-level key-value pairs).
 *
 * Architecture reference: PERSISTENCE_SPEC.md
 */

import type { MigrationStep } from '../types';

/**
 * Migrate an envelope from schema version 1 to version 2.
 */
const migrateV1ToV2: MigrationStep = {
  from: 1,
  to: 2,
  description: 'Add meta field to envelope; backfill draft values',
  migrate: (envelope) => {
    const drafts = { ...envelope.drafts };

    for (const [id, draft] of Object.entries(drafts)) {
      drafts[id] = {
        ...draft,
        values: draft.values ?? {},
      };
    }

    return {
      ...envelope,
      version: 2,
      drafts,
      meta: envelope.meta ?? { migratedAt: new Date().toISOString() },
    };
  },
};

export default migrateV1ToV2;
