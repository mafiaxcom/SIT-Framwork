import { describe, it, expect } from 'vitest';
import { parseEnvelope, validateEnvelope, isVersionSupported } from '../../persistence/validation';
import { CURRENT_SCHEMA_VERSION } from '../../persistence/types';

describe('parseEnvelope', () => {
  it('returns invalid for non-JSON raw string', () => {
    const result = parseEnvelope('not-json');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('Corrupt JSON');
  });

  it('returns invalid for non-object JSON', () => {
    const result = parseEnvelope('"string"');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('not an object');
  });

  it('returns invalid when version is missing', () => {
    const result = parseEnvelope(JSON.stringify({ drafts: {} }));
    expect(result.valid).toBe(false);
    expect(result.error).toContain('version');
  });

  it('returns invalid when version is not an integer', () => {
    const result = parseEnvelope(JSON.stringify({ version: 'v2', drafts: {} }));
    expect(result.valid).toBe(false);
    expect(result.error).toContain('version');
  });

  it('returns valid for a correct envelope', () => {
    const raw = JSON.stringify({
      version: CURRENT_SCHEMA_VERSION,
      drafts: {
        'sess-1': {
          sessionId: 'sess-1',
          savedAt: '2026-06-13T12:00:00Z',
          values: { key: 'value' },
        },
      },
    });
    const result = parseEnvelope(raw);
    expect(result.valid).toBe(true);
    expect(result.error).toBeNull();
  });

  it('returns repaired envelope when drafts are missing', () => {
    const raw = JSON.stringify({ version: 1 });
    const result = parseEnvelope(raw);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('Drafts');
    expect(result.repaired).toBeDefined();
    expect(result.repaired?.drafts).toEqual({});
  });
});

describe('validateEnvelope', () => {
  it('rejects non-object input', () => {
    const result = validateEnvelope(null);
    expect(result.valid).toBe(false);
  });

  it('rejects envelope without version', () => {
    const result = validateEnvelope({ drafts: {} });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('version');
  });

  it('rejects malformed drafts with repair', () => {
    const result = validateEnvelope({ version: 1, drafts: 'bad' });
    expect(result.valid).toBe(false);
    expect(result.repaired).toBeDefined();
    expect(result.repaired?.drafts).toEqual({});
  });

  it('accepts valid envelope', () => {
    const result = validateEnvelope({
      version: CURRENT_SCHEMA_VERSION,
      drafts: {
        's-1': { sessionId: 's-1', savedAt: '2026-01-01T00:00:00Z', values: {} },
      },
    });
    expect(result.valid).toBe(true);
    expect(result.error).toBeNull();
  });
});

describe('isVersionSupported', () => {
  it('returns true for version 1', () => {
    expect(isVersionSupported({ version: 1, drafts: {} })).toBe(true);
  });

  it('returns true for current version', () => {
    expect(isVersionSupported({ version: CURRENT_SCHEMA_VERSION, drafts: {} })).toBe(true);
  });

  it('returns false for version 0', () => {
    expect(isVersionSupported({ version: 0, drafts: {} })).toBe(false);
  });

  it('returns false for a negative version', () => {
    expect(isVersionSupported({ version: -1, drafts: {} })).toBe(false);
  });
});
