// ============================================================
// src/application/ports/session-repository-port.ts
//
// Session Repository port interface for the Trading Process
// Application.
//
// Defines the contract for persisting and querying
// AnalysisSession aggregates. Implementations (in-memory,
// SQLite, PostgreSQL, etc.) live in the infrastructure layer.
//
// Design decisions:
//   - The repository works with full domain Aggregate objects
//     (AnalysisSession), not DTOs. DTO conversion is the
//     responsibility of command/query handlers.
//   - save() is an upsert — the caller is responsible for
//     version-checking if optimistic concurrency is needed.
//   - Query methods return null or empty arrays instead of
//     throwing, so callers can distinguish "not found" from
//     "error" via the port contract.
// ============================================================

import type {
  AnalysisSession,
  SessionId,
  SessionStatus,
  Timeframe,
} from '../../domain';

import type { InstrumentType } from '../../instruments';

/**
 * Filter criteria for findByFilter queries.
 *
 * All fields are optional — only the provided fields are used
 * for filtering. If no fields are provided, all sessions are
 * returned.
 */
export interface SessionFilter {
  /** Filter by session status (e.g. IN_PROGRESS, COMPLETED). */
  status?: SessionStatus;
  /** Filter by trading instrument. */
  instrument?: InstrumentType;
}

/**
 * Repository for AnalysisSession aggregates.
 *
 * Methods:
 *   save()       — Upsert (insert or update) a session.
 *   findById()   — Look up a single session by ID.
 *   findActiveByInstrumentTimeframe() — Find an IN_PROGRESS
 *                  session for a given instrument+timeframe.
 *   findByFilter — Query sessions by status and/or instrument.
 *   delete()     — Remove a session by ID.
 */
export interface SessionRepository {
  /**
   * Upsert an AnalysisSession.
   *
   * If a session with the same sessionId already exists it is
   * replaced. If it does not exist it is inserted.
   *
   * @param session  The session to persist.
   */
  save(session: AnalysisSession): void;

  /**
   * Look up a session by its unique identifier.
   *
   * @param sessionId  The session ID to find.
   * @returns          The session, or null if not found.
   */
  findById(sessionId: SessionId): AnalysisSession | null;

  /**
   * Find an active (IN_PROGRESS) session for the given
   * instrument and timeframe.
   *
   * Domain invariant D-I14 guarantees at most one such session
   * exists at any time.
   *
   * @param instrument  The trading instrument.
   * @param timeframe   The higher timeframe (e.g. "H1").
   * @returns           The active session, or null if none.
   */
  findActiveByInstrumentTimeframe(
    instrument: InstrumentType,
    timeframe: Timeframe,
  ): AnalysisSession | null;

  /**
   * Query sessions by optional filter criteria.
   *
   * Returns all sessions matching the filter. If filter is empty
   * or all fields are undefined, returns every session.
   *
   * @param filter  Optional filtering criteria.
   * @returns       Zero or more matching sessions.
   */
  findByFilter(filter?: SessionFilter): AnalysisSession[];

  /**
   * Remove a session from the repository by ID.
   *
   * Idempotent — deleting a non-existent session is a no-op.
   *
   * @param sessionId  The session ID to remove.
   */
  delete(sessionId: SessionId): void;
}
