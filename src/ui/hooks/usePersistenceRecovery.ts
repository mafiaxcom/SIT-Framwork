/**
 * usePersistenceRecovery — hook that reads recovered drafts
 * from localStorage, provides restore/discard actions, and
 * integrates with the error queue.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import type { RecoveredDraft } from '../../persistence/types';
import { migrateEnvelope } from '../../persistence/migrations';
import { parseEnvelope } from '../../persistence/validation';
import { CURRENT_SCHEMA_VERSION } from '../../persistence/types';
import type { DraftData } from '../../persistence/types';

const STORAGE_KEY = 'sit_persistence';

export interface UsePersistenceRecoveryReturn {
  /** Drafts recovered from storage (discovered on mount). */
  recoveredDrafts: RecoveredDraft[];
  /** True while scanning storage on mount. */
  isLoading: boolean;
  /** Restore a draft and return its values, or null on failure. */
  restoreDraft: (sessionId: string) => Record<string, unknown> | null;
  /** Remove a draft from storage permanently. */
  discardDraft: (sessionId: string) => void;
  /** Discard all recovered drafts. */
  discardAllDrafts: () => void;
  /** True if there are any recovered drafts. */
  hasRecoveredDrafts: boolean;
  /** Clear the recovery state (after user acts on all drafts). */
  clearRecovery: () => void;
  /** Error message from the last restore/discard operation. */
  lastError: string | null;
}

function readEnvelope(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeEnvelope(raw: string): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, raw);
    return true;
  } catch {
    return false;
  }
}

export function usePersistenceRecovery(
  pushError?: (code: string, message: string) => void,
): UsePersistenceRecoveryReturn {
  const [recoveredDrafts, setRecoveredDrafts] = useState<RecoveredDraft[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastError, setLastError] = useState<string | null>(null);
  const draftsRef = useRef<Record<string, unknown>>({});

  // Scan localStorage on mount for recoverable drafts.
  useEffect(() => {
    const raw = readEnvelope();

    if (!raw) {
      setIsLoading(false);
      return;
    }

    const validation = parseEnvelope(raw);

    if (!validation.valid && !validation.repaired) {
      setIsLoading(false);
      return;
    }

    let envelope = validation.repaired ?? (() => {
      try { return JSON.parse(raw); } catch { return null; }
    })();

    if (!envelope) {
      setIsLoading(false);
      return;
    }

    // Apply migrations.
    const migrated = migrateEnvelope(envelope);
    if (migrated.applied.length > 0) {
      const ok = writeEnvelope(JSON.stringify(migrated.envelope));
      if (!ok) {
        pushError?.('PERSISTENCE_WARN', 'Draft data migrated but could not be persisted.');
      }
    }

    envelope = migrated.envelope;

    // Collect drafts.
    const drafts: RecoveredDraft[] = [];
    if (envelope.drafts) {
      const now = new Date().toISOString();
      for (const [sessionId, data] of Object.entries(envelope.drafts) as [string, DraftData][]) {
        drafts.push({
          sessionId,
          savedAt: data.savedAt,
          recoveredAt: now,
        });
      }
    }

    draftsRef.current = envelope.drafts ?? {};
    setRecoveredDrafts(drafts);
    setIsLoading(false);
  }, [pushError]);

  const restoreDraft = useCallback((sessionId: string): Record<string, unknown> | null => {
    const entry = draftsRef.current[sessionId] as Record<string, unknown> | undefined;
    if (!entry) {
      const msg = `No draft found for session "${sessionId}".`;
      setLastError(msg);
      pushError?.('PERSISTENCE_ERROR', msg);
      return null;
    }
    const values = entry.values as Record<string, unknown>;
    setLastError(null);
    return values ?? {};
  }, [pushError]);

  const discardDraft = useCallback((sessionId: string) => {
    setRecoveredDrafts((prev) => prev.filter((d) => d.sessionId !== sessionId));

    const raw = readEnvelope();
    if (!raw) return;

    try {
      const envelope = JSON.parse(raw);
      if (envelope.drafts?.[sessionId]) {
        delete envelope.drafts[sessionId];
        writeEnvelope(JSON.stringify(envelope));
      }
    } catch {
      setLastError('Failed to discard draft from storage.');
      pushError?.('PERSISTENCE_ERROR', 'Failed to discard draft from storage.');
    }
  }, [pushError]);

  const discardAllDrafts = useCallback(() => {
    setRecoveredDrafts([]);
    setLastError(null);

    const raw = readEnvelope();
    if (!raw) return;

    try {
      const envelope = JSON.parse(raw);
      envelope.drafts = {};
      writeEnvelope(JSON.stringify(envelope));
    } catch {
      setLastError('Failed to clear drafts from storage.');
      pushError?.('PERSISTENCE_ERROR', 'Failed to clear drafts from storage.');
    }
  }, [pushError]);

  const clearRecovery = useCallback(() => {
    setRecoveredDrafts([]);
    setLastError(null);
  }, []);

  return {
    recoveredDrafts,
    isLoading,
    restoreDraft,
    discardDraft,
    discardAllDrafts,
    hasRecoveredDrafts: recoveredDrafts.length > 0,
    clearRecovery,
    lastError,
  };
}
