import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SessionActionsMenu } from '../../components/sessions/SessionActionsMenu';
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

describe('SessionActionsMenu', () => {
  it('renders trigger button', () => {
    const session = makeSession('s1');
    render(<SessionActionsMenu session={session} onNavigate={() => {}} />);
    const btn = screen.getByLabelText(`Actions for ${session.instrument}`);
    expect(btn).toBeTruthy();
  });

  it('shows dropdown on trigger click', () => {
    const session = makeSession('s1');
    render(<SessionActionsMenu session={session} onNavigate={() => {}} />);
    fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
    expect(screen.getByText('Open Workflow')).toBeTruthy();
    expect(screen.getByText('View Analytics')).toBeTruthy();
  });

  it('shows Open Workflow and View Analytics for active sessions', () => {
    const session = makeSession('s1', { status: 'IN_PROGRESS' });
    render(<SessionActionsMenu session={session} onNavigate={() => {}} />);
    fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
    expect(screen.getByText('Open Workflow')).toBeTruthy();
    expect(screen.getByText('View Analytics')).toBeTruthy();
    expect(screen.queryByText('Open Review')).toBeNull();
  });

  it('shows Open Review and View Analytics for completed sessions', () => {
    const session = makeSession('s1', { status: 'COMPLETED' });
    render(<SessionActionsMenu session={session} onNavigate={() => {}} />);
    fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
    expect(screen.getByText('Open Review')).toBeTruthy();
    expect(screen.getByText('View Analytics')).toBeTruthy();
    expect(screen.queryByText('Open Workflow')).toBeNull();
  });

  it('shows Open Review and View Analytics for abandoned sessions', () => {
    const session = makeSession('s1', { status: 'ABANDONED' });
    render(<SessionActionsMenu session={session} onNavigate={() => {}} />);
    fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
    expect(screen.getByText('Open Review')).toBeTruthy();
    expect(screen.getByText('View Analytics')).toBeTruthy();
    expect(screen.queryByText('Open Workflow')).toBeNull();
  });

  it('calls onNavigate when a menu item is clicked', () => {
    const handleNavigate = vi.fn();
    const session = makeSession('s1', { status: 'IN_PROGRESS' });
    render(<SessionActionsMenu session={session} onNavigate={handleNavigate} />);
    fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
    fireEvent.click(screen.getByText('Open Workflow'));
    expect(handleNavigate).toHaveBeenCalledWith(session.sessionId, 'workflow');
  });

  it('calls onNavigate with analytics view', () => {
    const handleNavigate = vi.fn();
    const session = makeSession('s1', { status: 'COMPLETED' });
    render(<SessionActionsMenu session={session} onNavigate={handleNavigate} />);
    fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
    fireEvent.click(screen.getByText('View Analytics'));
    expect(handleNavigate).toHaveBeenCalledWith(session.sessionId, 'analytics');
  });

  it('closes dropdown after menu item click', () => {
    const session = makeSession('s1', { status: 'IN_PROGRESS' });
    render(<SessionActionsMenu session={session} onNavigate={() => {}} />);
    fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
    fireEvent.click(screen.getByText('Open Workflow'));
    expect(screen.queryByText('View Analytics')).toBeNull();
  });

  it('closes dropdown on outside click', () => {
    const session = makeSession('s1', { status: 'IN_PROGRESS' });
    render(<SessionActionsMenu session={session} onNavigate={() => {}} />);
    fireEvent.click(screen.getByLabelText(`Actions for ${session.instrument}`));
    // Should be open
    expect(screen.getByText('Open Workflow')).toBeTruthy();
    // Click outside (document body)
    fireEvent.mouseDown(document.body);
    expect(screen.queryByText('Open Workflow')).toBeNull();
  });
});
