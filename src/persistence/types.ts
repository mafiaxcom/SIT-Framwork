/**
 * Persistence Schema — defines the shape of data stored
 * in localStorage and the versioning system.
 *
 * Architecture reference: PERSISTENCE_SPEC.md
 */

// ============================================================
// Schema Versioning
// ============================================================

/** Current schema version for localStorage blobs. */
export const CURRENT_SCHEMA_VERSION = 2;

// ============================================================
// Draft Data
// ============================================================

/** Serializable snapshot of session data saved to localStorage. */
export interface DraftData {
  /** The session ID this draft belongs to. */
  sessionId: string;
  /** Timestamp when the draft was last saved. */
  savedAt: string;
  /** Serialised application state values (key-value pairs). */
  values: Record<string, unknown>;
}

// ============================================================
// Persisted Envelope
// ============================================================

/**
 * Wrapper stored in a single localStorage key.
 * Every read/write goes through this envelope so migration
 * and corruption checks are always applied.
 */
export interface PersistenceEnvelope {
  /** Schema version used when this blob was written. */
  version: number;
  /** Session drafts keyed by sessionId. */
  drafts: Record<string, DraftData>;
  /** Optional metadata for forward-compatibility. */
  meta?: Record<string, unknown>;
}

// ============================================================
// Migration Framework
// ============================================================

/** A function that upgrades an envelope from version N to N+1. */
export type MigrationFn = (
  envelope: PersistenceEnvelope,
) => PersistenceEnvelope;

/** Descriptor for a single migration step. */
export interface MigrationStep {
  /** The source version this migration upgrades from. */
  from: number;
  /** The target version this migration upgrades to. */
  to: number;
  /** The migration function. */
  migrate: MigrationFn;
  /** Human-readable summary of the change (for logging). */
  description: string;
}

// ============================================================
// Validation
// ============================================================

/** Result of a validation check. */
export interface ValidationResult {
  /** True if the envelope passes all checks. */
  valid: boolean;
  /** Human-readable error if invalid (null when valid). */
  error: string | null;
  /** Recovered (best-effort) envelope if repairs were attempted. */
  repaired?: PersistenceEnvelope;
}

// ============================================================
// Recovery State (for the UI)
// ============================================================

/** Describes a recovered draft presented to the user. */
export interface RecoveredDraft {
  /** The session ID. */
  sessionId: string;
  /** When the draft was last saved. */
  savedAt: string;
  /** When the draft was recovered (discovered in storage). */
  recoveredAt: string;
}
