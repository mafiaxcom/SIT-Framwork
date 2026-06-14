import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SessionArchiveView } from '../../components/sessions/SessionArchiveView';
import type { SessionSummaryDTO } from '../../../application';

function makeSession(id: string, overrides: Partial<SessionSummaryDTO> = {}): SessionSummaryDTO {
  return {
    sessionId: id,
    instrument: 'EUR/USD',
    timeframe: 'H1',
    status: 'IN_PROGRESS',
    startedAt: '2025-01-01T10:00:00Z',
    completedSteps: 0,
    totalSteps: 13,
    progressPercent: 0,
    currentStepId: null,
    totalScore: null,
    scoreBucketLabel: null,
    ...overrides,
  };
}

describe('SessionArchiveView', () => {
  const renderCard = (s: SessionSummaryDTO) => <div key={s.sessionId}>{s.instrument} — {s.timeframe}</div>;

  it('shows empty state when no sessions in any section', () => {
    render(
      <SessionArchiveView
        activeSessions={[]}
        completedSessions={[]}
        abandonedSessions={[]}
        collapsedSections={{}}
        onToggleSection={() => {}}
        renderSessionCard={renderCard}
        emptyState={<div>No sessions found</div>}
      />,
    );
    expect(screen.getByText('No sessions found')).toBeTruthy();
  });

  it('renders active sessions section', () => {
    const active = makeSession('s1', { status: 'IN_PROGRESS' });
    render(
      <SessionArchiveView
        activeSessions={[active]}
        completedSessions={[]}
        abandonedSessions={[]}
        collapsedSections={{ active: false }}
        onToggleSection={() => {}}
        renderSessionCard={renderCard}
        emptyState={null}
      />,
    );
    expect(screen.getByText(/Active Sessions \(1\)/)).toBeTruthy();
    expect(screen.getByText(/EUR\/USD/)).toBeTruthy();
  });

  it('renders completed sessions section', () => {
    const completed = makeSession('s1', { status: 'COMPLETED' });
    render(
      <SessionArchiveView
        activeSessions={[]}
        completedSessions={[completed]}
        abandonedSessions={[]}
        collapsedSections={{ completed: false }}
        onToggleSection={() => {}}
        renderSessionCard={renderCard}
        emptyState={null}
      />,
    );
    expect(screen.getByText(/Completed Sessions \(1\)/)).toBeTruthy();
  });

  it('renders abandoned sessions section', () => {
    const abandoned = makeSession('s1', { status: 'ABANDONED' });
    render(
      <SessionArchiveView
        activeSessions={[]}
        completedSessions={[]}
        abandonedSessions={[abandoned]}
        collapsedSections={{ abandoned: false }}
        onToggleSection={() => {}}
        renderSessionCard={renderCard}
        emptyState={null}
      />,
    );
    expect(screen.getByText(/Abandoned Sessions \(1\)/)).toBeTruthy();
  });

  it('hides session cards when section is collapsed', () => {
    const active = makeSession('s1', { status: 'IN_PROGRESS', instrument: 'BTC/USD' });
    render(
      <SessionArchiveView
        activeSessions={[active]}
        completedSessions={[]}
        abandonedSessions={[]}
        collapsedSections={{ active: true }}
        onToggleSection={() => {}}
        renderSessionCard={renderCard}
        emptyState={null}
      />,
    );
    expect(screen.getByText(/Active Sessions \(1\)/)).toBeTruthy();
    // Card content should be hidden
    const cards = screen.queryByText('BTC/USD');
    expect(cards).toBeNull();
  });

  it('toggles section expansion on header click', () => {
    const toggle = vi.fn();
    const active = makeSession('s1', { status: 'IN_PROGRESS' });
    render(
      <SessionArchiveView
        activeSessions={[active]}
        completedSessions={[]}
        abandonedSessions={[]}
        collapsedSections={{ active: true }}
        onToggleSection={toggle}
        renderSessionCard={renderCard}
        emptyState={null}
      />,
    );
    fireEvent.click(screen.getByText(/Active Sessions \(1\)/));
    expect(toggle).toHaveBeenCalledWith('active');
  });

  it('supports keyboard toggle with Enter key', () => {
    const toggle = vi.fn();
    const active = makeSession('s1', { status: 'IN_PROGRESS' });
    render(
      <SessionArchiveView
        activeSessions={[active]}
        completedSessions={[]}
        abandonedSessions={[]}
        collapsedSections={{ active: true }}
        onToggleSection={toggle}
        renderSessionCard={renderCard}
        emptyState={null}
      />,
    );
    const header = screen.getByText(/Active Sessions \(1\)/);
    fireEvent.keyDown(header, { key: 'Enter' });
    expect(toggle).toHaveBeenCalledWith('active');
  });

  it('supports keyboard toggle with Space key', () => {
    const toggle = vi.fn();
    const active = makeSession('s1', { status: 'IN_PROGRESS' });
    render(
      <SessionArchiveView
        activeSessions={[active]}
        completedSessions={[]}
        abandonedSessions={[]}
        collapsedSections={{ active: true }}
        onToggleSection={toggle}
        renderSessionCard={renderCard}
        emptyState={null}
      />,
    );
    const header = screen.getByText(/Active Sessions \(1\)/);
    fireEvent.keyDown(header, { key: ' ' });
    expect(toggle).toHaveBeenCalledWith('active');
  });

  it('does not render empty sections', () => {
    render(
      <SessionArchiveView
        activeSessions={[]}
        completedSessions={[]}
        abandonedSessions={[makeSession('s1', { status: 'ABANDONED' })]}
        collapsedSections={{ abandoned: false }}
        onToggleSection={() => {}}
        renderSessionCard={renderCard}
        emptyState={null}
      />,
    );
    expect(screen.queryByText(/Active Sessions/)).toBeNull();
    expect(screen.queryByText(/Completed Sessions/)).toBeNull();
    expect(screen.getByText(/Abandoned Sessions \(1\)/)).toBeTruthy();
  });
});
