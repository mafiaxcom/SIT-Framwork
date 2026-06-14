/**
 * Migration barrel — registers all migration steps on import.
 *
 * Architecture reference: PERSISTENCE_SPEC.md
 */

import { registerMigration } from './registry';
import migrateV1ToV2 from './v1_to_v2';

// Register all known migrations. Order is irrelevant because
// registry.ts sorts by source version.
registerMigration(migrateV1ToV2);

export {
  registerMigration,
  getMigrations,
  migrateEnvelope,
  canMigrate,
} from './registry';

export type { MigrationStep } from '../types';
