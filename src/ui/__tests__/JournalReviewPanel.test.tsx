import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { JournalReviewPanel } from '../components/JournalReviewPanel';
import type { JournalDTO } from '../../application';

function makeJournal(overrides: Partial<JournalDTO> = {}): JournalDTO {
  return {
    journalId: 'j1',
    sessionId: 's1',
    sessionOutcome: 'SETUP_PLAYED_OUT_AS_PLANNED',
    processReflection: 'Followed the process well.',
    emotionalState: 'Calm and focused',
    whatWentWell: 'Stuck to the plan',
    whatToImprove: 'Entry timing could be better',
    keyLesson: 'Patience pays off',
    createdAt: '2025-01-01T12:00:00Z',
    ...overrides,
  };
}

describe('JournalReviewPanel', () => {
  it('shows empty state when journal is null', () => {
    render(<JournalReviewPanel journal={null} />);
    expect(screen.getByText(/No journal entry/)).toBeTruthy();
    expect(screen.getByText(/session was abandoned before step 13/)).toBeTruthy();
  });

  it('renders the session outcome label', () => {
    const journal = makeJournal({ sessionOutcome: 'SETUP_PLAYED_OUT_AS_PLANNED' });
    render(<JournalReviewPanel journal={journal} />);
    expect(screen.getByText('Setup Played Out As Planned')).toBeTruthy();
  });

  it('renders all required text fields', () => {
    const journal = makeJournal();
    render(<JournalReviewPanel journal={journal} />);
    expect(screen.getByText('Session Journal')).toBeTruthy();
    expect(screen.getAllByText('Process Reflection').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Followed the process well.')).toBeTruthy();
    expect(screen.getByText('Stuck to the plan')).toBeTruthy();
    expect(screen.getByText('Entry timing could be better')).toBeTruthy();
    expect(screen.getByText('Patience pays off')).toBeTruthy();
  });

  it('shows emotional state when provided', () => {
    const journal = makeJournal({ emotionalState: 'Calm and focused' });
    render(<JournalReviewPanel journal={journal} />);
    expect(screen.getByText('Calm and focused')).toBeTruthy();
    expect(screen.getByText('Emotional State')).toBeTruthy();
  });

  it('does not show emotional state label when null', () => {
    const journal = makeJournal({ emotionalState: null });
    render(<JournalReviewPanel journal={journal} />);
    expect(screen.queryByText('Emotional State')).toBeNull();
  });

  it('shows mandatory context text', () => {
    const journal = makeJournal();
    render(<JournalReviewPanel journal={journal} />);
    expect(screen.getByText(/not the financial result/)).toBeTruthy();
  });

  it('displays the creation timestamp', () => {
    const journal = makeJournal({ createdAt: '2025-01-01T12:00:00Z' });
    render(<JournalReviewPanel journal={journal} />);
    expect(screen.getByText(/Created:/)).toBeTruthy();
  });

  it('displays all five session outcome labels correctly', () => {
    const outcomes: Array<[string, string]> = [
      ['SETUP_PLAYED_OUT_AS_PLANNED', 'Setup Played Out As Planned'],
      ['SETUP_DID_NOT_PLAY_OUT_AS_PLANNED', 'Setup Did Not Play Out As Planned'],
      ['PROCESS_FOLLOWED_NO_TRADE_TAKEN', 'Process Followed, No Trade Taken'],
      ['SESSION_ABANDONED', 'Session Abandoned'],
      ['EARLY_EXIT', 'Early Exit'],
    ];

    for (const [code, label] of outcomes) {
      const { unmount } = render(<JournalReviewPanel journal={makeJournal({ sessionOutcome: code })} />);
      expect(screen.getByText(label)).toBeTruthy();
      unmount();
    }
  });

  it('shows raw enum value for unrecognised outcomes', () => {
    const journal = makeJournal({ sessionOutcome: 'UNKNOWN_OUTCOME' });
    render(<JournalReviewPanel journal={journal} />);
    expect(screen.getByText('UNKNOWN_OUTCOME')).toBeTruthy();
  });
});
