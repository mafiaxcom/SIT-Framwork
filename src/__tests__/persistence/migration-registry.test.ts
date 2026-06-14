import { describe, it, expect, beforeEach } from 'vitest';
import {
  registerMigration,
  getMigrations,
  migrateEnvelope,
  canMigrate,
  clearRegistry,
} from '../../persistence/migrations/registry';

describe('migration registry', () => {
  beforeEach(() => {
    clearRegistry();
  });

  it('starts with no migrations', () => {
    // The registry may have pre-registered migrations from the
    // barrel import in other files, but this module's registry
    // starts empty.
    expect(getMigrations()).toEqual([]);
  });

  it('registers and retrieves a migration step', () => {
    const step = {
      from: 1,
      to: 2,
      description: 'Test migration',
      migrate: (e: any) => ({ ...e, version: 2 }),
    };
    registerMigration(step);
    const steps = getMigrations();
    expect(steps).toHaveLength(1);
    expect(steps[0].from).toBe(1);
    expect(steps[0].to).toBe(2);
  });

  it('sorts migrations by source version', () => {
    registerMigration({ from: 3, to: 4, description: 'v3→4', migrate: (e: any) => ({ ...e, version: 4 }) });
    registerMigration({ from: 1, to: 2, description: 'v1→2', migrate: (e: any) => ({ ...e, version: 2 }) });
    registerMigration({ from: 2, to: 3, description: 'v2→3', migrate: (e: any) => ({ ...e, version: 3 }) });

    const steps = getMigrations();
    expect(steps[0].from).toBe(1);
    expect(steps[1].from).toBe(2);
    expect(steps[2].from).toBe(3);
  });

  it('migrateEnvelope applies chained migrations in order', () => {
    registerMigration({ from: 1, to: 2, description: 'v1→2', migrate: (e: any) => ({ ...e, version: 2, applied: [...(e.applied || []), 'v1→2'] }) });
    registerMigration({ from: 2, to: 3, description: 'v2→3', migrate: (e: any) => ({ ...e, version: 3, applied: [...(e.applied || []), 'v2→3'] }) });

    const { envelope, applied } = migrateEnvelope({ version: 1, drafts: {} } as any);
    expect(envelope.version).toBeLessThanOrEqual(3);
    expect(applied).toHaveLength(2);
    expect(applied[0]).toBe('v1→2');
    expect(applied[1]).toBe('v2→3');
  });

  it('migrateEnvelope returns unchanged when already current', () => {
    registerMigration({ from: 1, to: 2, description: 'test', migrate: (e: any) => e });
    const { envelope, applied } = migrateEnvelope({ version: 2, drafts: {} } as any);
    expect(envelope.version).toBe(2);
    expect(applied).toHaveLength(0);
  });

  it('canMigrate returns true for version at or above current', () => {
    expect(canMigrate(10)).toBe(true);
  });
});
