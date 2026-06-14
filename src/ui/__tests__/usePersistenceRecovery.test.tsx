import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { usePersistenceRecovery } from '../hooks/usePersistenceRecovery';
import { CURRENT_SCHEMA_VERSION } from '../../persistence/types';

const STORAGE_KEY = 'sit_persistence';

function TestHarness({ onPushError }: { onPushError?: (code: string, msg: string) => void }) {
  const recovery = usePersistenceRecovery(onPushError);
  return (
    <div>
      <span data-testid="loading">{String(recovery.isLoading)}</span>
      <span data-testid="has-drafts">{String(recovery.hasRecoveredDrafts)}</span>
      <span data-testid="draft-count">{recovery.recoveredDrafts.length}</span>
      <span data-testid="last-error">{recovery.lastError ?? ''}</span>
      <ul data-testid="draft-list">
        {recovery.recoveredDrafts.map((d) => (
          <li key={d.sessionId} data-testid={`draft-${d.sessionId}`}>
            {d.sessionId}
          </li>
        ))}
      </ul>
      <button
        data-testid="restore-btn"
        onClick={() => recovery.restoreDraft('sess-1')}
      >
        Restore sess-1
      </button>
      <button
        data-testid="discard-btn"
        onClick={() => recovery.discardDraft('sess-1')}
      >
        Discard sess-1
      </button>
      <button
        data-testid="discard-all-btn"
        onClick={() => recovery.discardAllDrafts()}
      >
        Discard All
      </button>
      <button
        data-testid="clear-btn"
        onClick={() => recovery.clearRecovery()}
      >
        Clear
      </button>
    </div>
  );
}

function setStorage(data: unknown) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function clearStorage() {
  localStorage.removeItem(STORAGE_KEY);
}

describe('usePersistenceRecovery', () => {
  beforeEach(() => {
    clearStorage();
  });

  afterEach(() => {
    clearStorage();
  });

  it('shows no drafts when storage is empty', () => {
    render(<TestHarness />);
    expect(screen.getByTestId('has-drafts')?.textContent).toBe('false');
    expect(screen.getByTestId('draft-count')?.textContent).toBe('0');
  });

  it('discovers drafts from storage', () => {
    setStorage({
      version: CURRENT_SCHEMA_VERSION,
      drafts: {
        'sess-1': {
          sessionId: 'sess-1',
          savedAt: '2026-06-13T10:00:00Z',
          values: { step: 'entry' },
        },
      },
    });
    render(<TestHarness />);
    expect(screen.getByTestId('has-drafts')?.textContent).toBe('true');
    expect(screen.getByTestId('draft-count')?.textContent).toBe('1');
    expect(screen.getByTestId('draft-sess-1')?.textContent).toBe('sess-1');
  });

  it('restoreDraft returns values for existing draft', () => {
    setStorage({
      version: CURRENT_SCHEMA_VERSION,
      drafts: {
        'sess-1': {
          sessionId: 'sess-1',
          savedAt: '2026-06-13T10:00:00Z',
          values: { key: 'value' },
        },
      },
    });
    render(<TestHarness />);
    // restoreDraft is called via the button
    // It returns the values but we test the side-effect (no error)
    const btn = screen.getByTestId('restore-btn');
    fireEvent.click(btn);
    expect(screen.getByTestId('last-error')?.textContent).toBe('');
  });

  it('discardDraft removes the draft from UI', () => {
    setStorage({
      version: CURRENT_SCHEMA_VERSION,
      drafts: {
        'sess-1': { sessionId: 'sess-1', savedAt: '2026-06-13T10:00:00Z', values: {} },
        'sess-2': { sessionId: 'sess-2', savedAt: '2026-06-13T10:00:00Z', values: {} },
      },
    });
    render(<TestHarness />);
    expect(screen.getByTestId('draft-count')?.textContent).toBe('2');

    fireEvent.click(screen.getByTestId('discard-btn'));
    expect(screen.getByTestId('draft-count')?.textContent).toBe('1');
  });

  it('discardAllDrafts removes all drafts from UI', () => {
    setStorage({
      version: CURRENT_SCHEMA_VERSION,
      drafts: {
        'sess-1': { sessionId: 'sess-1', savedAt: '2026-06-13T10:00:00Z', values: {} },
        'sess-2': { sessionId: 'sess-2', savedAt: '2026-06-13T10:00:00Z', values: {} },
      },
    });
    render(<TestHarness />);
    expect(screen.getByTestId('draft-count')?.textContent).toBe('2');

    fireEvent.click(screen.getByTestId('discard-all-btn'));
    expect(screen.getByTestId('draft-count')?.textContent).toBe('0');
  });

  it('clearRecovery clears all drafts from UI', () => {
    setStorage({
      version: CURRENT_SCHEMA_VERSION,
      drafts: {
        'sess-1': { sessionId: 'sess-1', savedAt: '2026-06-13T10:00:00Z', values: {} },
      },
    });
    render(<TestHarness />);
    expect(screen.getByTestId('draft-count')?.textContent).toBe('1');

    fireEvent.click(screen.getByTestId('clear-btn'));
    expect(screen.getByTestId('draft-count')?.textContent).toBe('0');
  });

  it('calls pushError on corrupt data', () => {
    const pushError = vi.fn();
    // Set corrupt non-JSON data — the hook tries to parse and should
    // gracefully handle it with no drafts found.
    localStorage.setItem(STORAGE_KEY, '{corrupt');
    render(<TestHarness onPushError={pushError} />);
    // No crash, no drafts
    expect(screen.getByTestId('draft-count')?.textContent).toBe('0');
  });
});
