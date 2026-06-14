// ============================================================
// src/application/queries/journal-queries.ts
//
// Journal query handlers — read-only operations for retrieving
// journal entries.
//
// UC-J2: GetJournalEntry — returns the JournalDTO for a session.
// ============================================================

import type { SessionId } from '../../domain';
import type { SessionRepository } from '../ports/session-repository-port';

import {
  SESSION_NOT_FOUND,
  success,
  failure,
} from '../errors';

import { toJournalDTO } from '../commands/mappers';
import type { JournalDTO } from '../dtos';
import type { Result, AppError } from '../errors';

// ============================================================
// Query types
// ============================================================

export interface GetJournalEntryQuery {
  type: 'GET_JOURNAL_ENTRY';
  payload: {
    sessionId: SessionId;
  };
}

export type JournalQuery = GetJournalEntryQuery;

// ============================================================
// UC-J2: GetJournalEntry
// ============================================================

/**
 * Retrieve the journal entry for a session.
 *
 * Sessions can have at most one journal entry (created at step 13).
 * Returns the journal entry or a NOT_FOUND error if the session
 * does not exist or has no journal entry.
 */
export function handleGetJournalEntry(
  query: GetJournalEntryQuery,
  sessionRepo: SessionRepository,
): Result<JournalDTO, AppError> {
  const session = sessionRepo.findById(query.payload.sessionId);
  if (!session) {
    return failure(SESSION_NOT_FOUND);
  }

  const entry = session.journalEntries[0];
  if (!entry) {
    return failure({
      ...SESSION_NOT_FOUND,
      code: 'JOURNAL_NOT_FOUND',
      message: 'No journal entry found for this session.',
      displayMessage: 'No journal entry has been created for this session yet.',
    });
  }

  return success(toJournalDTO(entry));
}
