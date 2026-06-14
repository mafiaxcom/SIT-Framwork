import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PersistenceRecoveryModal } from '../components/persistence/PersistenceRecoveryModal';
import type { RecoveredDraft } from '../../persistence/types';

function makeDraft(overrides: Partial<RecoveredDraft> = {}): RecoveredDraft {
  return {
    sessionId: 'sess-1',
    savedAt: '2026-06-13T10:00:00Z',
    recoveredAt: '2026-06-13T12:00:00Z',
    ...overrides,
  };
}

describe('PersistenceRecoveryModal', () => {
  it('renders nothing when drafts array is empty', () => {
    const { container } = render(
      <PersistenceRecoveryModal
        drafts={[]}
        onRestore={vi.fn()}
        onDiscard={vi.fn()}
        onDiscardAll={vi.fn()}
        onClose={vi.fn()}
        lastError={null}
      />,
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders dialog with heading', () => {
    render(
      <PersistenceRecoveryModal
        drafts={[makeDraft()]}
        onRestore={vi.fn()}
        onDiscard={vi.fn()}
        onDiscardAll={vi.fn()}
        onClose={vi.fn()}
        lastError={null}
      />,
    );
    expect(screen.getByText('Recovered Drafts')).toBeTruthy();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByLabelText(/Restore draft/)).toBeTruthy();
    expect(screen.getByLabelText(/Discard draft/)).toBeTruthy();
  });

  it('displays draft session ID and dates', () => {
    render(
      <PersistenceRecoveryModal
        drafts={[makeDraft({ sessionId: 'sess-abc' })]}
        onRestore={vi.fn()}
        onDiscard={vi.fn()}
        onDiscardAll={vi.fn()}
        onClose={vi.fn()}
        lastError={null}
      />,
    );
    expect(screen.getByText(/sess-abc/)).toBeTruthy();
  });

  it('calls onRestore when Restore is clicked', () => {
    const onRestore = vi.fn();
    render(
      <PersistenceRecoveryModal
        drafts={[makeDraft({ sessionId: 'sess-1' })]}
        onRestore={onRestore}
        onDiscard={vi.fn()}
        onDiscardAll={vi.fn()}
        onClose={vi.fn()}
        lastError={null}
      />,
    );
    fireEvent.click(screen.getByLabelText('Restore draft for session sess-1'));
    expect(onRestore).toHaveBeenCalledWith('sess-1');
  });

  it('calls onDiscard when Discard is clicked', () => {
    const onDiscard = vi.fn();
    render(
      <PersistenceRecoveryModal
        drafts={[makeDraft({ sessionId: 'sess-2' })]}
        onRestore={vi.fn()}
        onDiscard={onDiscard}
        onDiscardAll={vi.fn()}
        onClose={vi.fn()}
        lastError={null}
      />,
    );
    fireEvent.click(screen.getByLabelText('Discard draft for session sess-2'));
    expect(onDiscard).toHaveBeenCalledWith('sess-2');
  });

  it('calls onClose when Escape is pressed', () => {
    const onClose = vi.fn();
    render(
      <PersistenceRecoveryModal
        drafts={[makeDraft()]}
        onRestore={vi.fn()}
        onDiscard={vi.fn()}
        onDiscardAll={vi.fn()}
        onClose={onClose}
        lastError={null}
      />,
    );
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('calls onDiscardAll when Discard All is clicked (multiple drafts)', () => {
    const onDiscardAll = vi.fn();
    render(
      <PersistenceRecoveryModal
        drafts={[makeDraft({ sessionId: 's-a' }), makeDraft({ sessionId: 's-b' })]}
        onRestore={vi.fn()}
        onDiscard={vi.fn()}
        onDiscardAll={onDiscardAll}
        onClose={vi.fn()}
        lastError={null}
      />,
    );
    fireEvent.click(screen.getByLabelText('Discard all recovered drafts'));
    expect(onDiscardAll).toHaveBeenCalled();
  });

  it('shows error message when lastError is set', () => {
    render(
      <PersistenceRecoveryModal
        drafts={[makeDraft()]}
        onRestore={vi.fn()}
        onDiscard={vi.fn()}
        onDiscardAll={vi.fn()}
        onClose={vi.fn()}
        lastError="Something went wrong"
      />,
    );
    expect(screen.getByText('Something went wrong')).toBeTruthy();
  });

  it('has proper aria attributes', () => {
    render(
      <PersistenceRecoveryModal
        drafts={[makeDraft()]}
        onRestore={vi.fn()}
        onDiscard={vi.fn()}
        onDiscardAll={vi.fn()}
        onClose={vi.fn()}
        lastError={null}
      />,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
  });
});
