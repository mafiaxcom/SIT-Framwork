/**
 * Persistence Validation — corruption detection and best-effort
 * repair for persisted blobs.
 *
 * Architecture reference: PERSISTENCE_SPEC.md
 */

import type {
  PersistenceEnvelope,
  ValidationResult,
} from './types';
import { CURRENT_SCHEMA_VERSION } from './types';

// ============================================================
// Internal helpers
// ============================================================

function isNonNullObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidDrafts(value: unknown): value is Record<string, unknown> {
  if (!isNonNullObject(value)) return false;
  for (const key of Object.keys(value)) {
    const draft = (value as Record<string, unknown>)[key];
    if (!isNonNullObject(draft)) return false;
    const d = draft as Record<string, unknown>;
    if (typeof d.sessionId !== 'string') return false;
    if (typeof d.savedAt !== 'string') return false;
    if (typeof d.values !== 'object' || d.values === null) return false;
  }
  return true;
}

// ============================================================
// Public API
// ============================================================

/**
 * Attempt to parse a raw string into a PersistenceEnvelope.
 * Returns the parsed envelope (best-effort) even when errors
 * are present so callers can decide how to handle.
 */
export function parseEnvelope(raw: string): ValidationResult {
  // 1. Must be valid JSON.
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { valid: false, error: 'Corrupt JSON — could not parse.' };
  }

  // 2. Must be an object.
  if (!isNonNullObject(parsed)) {
    return { valid: false, error: 'Top-level value is not an object.' };
  }

  const envelope = parsed as Record<string, unknown>;

  // 3. Must have a numeric version.
  if (typeof envelope.version !== 'number' || !Number.isInteger(envelope.version)) {
    return { valid: false, error: 'Missing or invalid schema version.' };
  }

  // 4. Drafts must be a valid map.
  if (!envelope.drafts || !isValidDrafts(envelope.drafts)) {
    // Provide an empty drafts object so the app can still function.
    return {
      valid: false,
      error: 'Drafts section is missing or malformed — resetting drafts.',
      repaired: {
        version: envelope.version as number,
        drafts: {},
        meta: isNonNullObject(envelope.meta)
          ? (envelope.meta as Record<string, unknown>)
          : undefined,
      },
    };
  }

  return {
    valid: true,
    error: null,
  };
}

/**
 * Validate and optionally repair a full PersistenceEnvelope.
 */
export function validateEnvelope(
  envelope: unknown,
): ValidationResult {
  if (!isNonNullObject(envelope)) {
    return { valid: false, error: 'Envelope is not an object.' };
  }

  const e = envelope as Record<string, unknown>;

  if (typeof e.version !== 'number') {
    return { valid: false, error: 'Envelope is missing a numeric version.' };
  }

  if (!isNonNullObject(e.drafts)) {
    return {
      valid: false,
      error: 'Envelope drafts are missing.',
      repaired: {
        version: e.version as number,
        drafts: {},
        meta: isNonNullObject(e.meta)
          ? (e.meta as Record<string, unknown>)
          : undefined,
      },
    };
  }

  if (!isValidDrafts(e.drafts)) {
    return {
      valid: false,
      error: 'Envelope contains malformed draft entries.',
      repaired: {
        version: e.version as number,
        drafts: {},
        meta: isNonNullObject(e.meta)
          ? (e.meta as Record<string, unknown>)
          : undefined,
      },
    };
  }

  return { valid: true, error: null };
}

/**
 * Check that the envelope version is at or below the current
 * schema version (i.e. it can be migrated forward).
 */
export function isVersionSupported(envelope: PersistenceEnvelope): boolean {
  return (
    typeof envelope.version === 'number' &&
    envelope.version >= 1 &&
    envelope.version <= CURRENT_SCHEMA_VERSION
  );
}
