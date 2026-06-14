import { describe, it, expect, beforeEach } from 'vitest';
import { AuditService } from '../../audit';
import type { AuditAction } from '../../audit';

describe('AuditService', () => {
  let service: AuditService;

  beforeEach(() => {
    service = new AuditService(100);
  });

  it('starts with zero entries', () => {
    expect(service.count).toBe(0);
    expect(service.getAll()).toEqual([]);
  });

  it('records a single entry', () => {
    service.record('session_created');
    expect(service.count).toBe(1);

    const all = service.getAll();
    expect(all[0].action).toBe('session_created');
    expect(all[0].timestamp).toBeTruthy();
    expect(all[0].id).toBeTruthy();
  });

  it('records with details', () => {
    service.record('data_imported', { source: 'file' });
    const entry = service.getAll()[0];
    expect(entry.details).toEqual({ source: 'file' });
  });

  it('records all supported action types', () => {
    const actions: AuditAction[] = [
      'session_created',
      'session_deleted',
      'data_imported',
      'data_exported',
      'draft_recovered',
      'draft_discarded',
      'migration_applied',
      'telemetry_configured',
    ];
    for (const action of actions) {
      service.record(action);
    }
    expect(service.count).toBe(actions.length);
  });

  it('query filters by action', () => {
    service.record('session_created');
    service.record('data_imported');
    service.record('session_deleted');

    const sessions = service.query('session_created');
    expect(sessions).toHaveLength(1);
    expect(sessions[0].action).toBe('session_created');
  });

  it('query filters by timestamp', () => {
    const before = new Date(Date.now() + 1000).toISOString();
    service.record('session_created');

    const results = service.query(undefined, before);
    expect(results).toHaveLength(0);
  });

  it('clear resets all entries', () => {
    service.record('session_created');
    service.record('data_imported');
    service.clear();
    expect(service.count).toBe(0);
    expect(service.getAll()).toEqual([]);
  });

  it('caps entries at maxEntries', () => {
    const small = new AuditService(3);
    small.record('session_created');
    small.record('data_imported');
    small.record('data_exported');
    small.record('draft_discarded'); // this should evict the first

    expect(small.count).toBe(3);
    expect(small.getAll()[0].action).toBe('data_imported');
  });

  it('generates unique IDs', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i++) {
      service.record('session_created');
      ids.add(service.getAll()[i].id);
    }
    expect(ids.size).toBe(100);
  });

  it('query with no filters returns all', () => {
    service.record('session_created');
    service.record('data_imported');
    expect(service.query()).toHaveLength(2);
  });
});
