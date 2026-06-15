// ============================================================
// src/infrastructure/persistence/in-memory/in-memory-session-repository.ts
//
// In-memory implementation of SessionRepository.
//
// Map-backed storage. Suitable for development, testing, and
// single-process deployments.
//
// Thread-safety: NOT required (single-thread assumption).
// ============================================================

import type { AnalysisSession, SessionId, Timeframe, SessionStatus } from '../../../domain';
import type { SessionRepository, SessionFilter } from '../../../application/ports';
import type { InstrumentType } from '../../../instruments';

/**
 * In-memory session repository.
 *
 * Stores sessions in a Map<SessionId, AnalysisSession>.
 * All operations are synchronous and in-memory.
 */
export class InMemorySessionRepository implements SessionRepository {
  private readonly sessions = new Map<string, AnalysisSession>();

  save(session: AnalysisSession): void {
    this.sessions.set(session.sessionId, structuredClone(session));
  }

  findById(sessionId: SessionId): AnalysisSession | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;
    return structuredClone(session);
  }

  findActiveByInstrumentTimeframe(
    instrument: InstrumentType,
    timeframe: Timeframe,
  ): AnalysisSession | null {
    for (const session of this.sessions.values()) {
      if (
        session.instrument === instrument &&
        session.timeframe === timeframe &&
        session.status === 'IN_PROGRESS'
      ) {
        return structuredClone(session);
      }
    }
    return null;
  }

  findByFilter(filter?: SessionFilter): AnalysisSession[] {
    const all = Array.from(this.sessions.values());

    if (!filter) {
      return all.map((s) => structuredClone(s));
    }

    return all
      .filter((session) => {
        if (filter.status && session.status !== filter.status) return false;
        if (filter.instrument && session.instrument !== filter.instrument) return false;
        return true;
      })
      .map((s) => structuredClone(s));
  }

  delete(sessionId: SessionId): void {
    this.sessions.delete(sessionId);
  }

  /**
   * Return the number of stored sessions (useful in tests).
   */
  count(): number {
    return this.sessions.size;
  }

  /**
   * Remove all sessions (useful in tests and teardown).
   */
  clear(): void {
    this.sessions.clear();
  }
}
