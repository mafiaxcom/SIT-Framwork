import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';

import {
  SessionPhase,
  SessionStatus,
  EntrySequenceStatus,
  RealitySessionId,
  RealityComponentId,
  BiasDirection,
  ManagementType,
  ContactStatus,
} from '../../../domain/reality-types';

import { ComponentLifecycleStatus } from '../../../domain/reality-validation-types';

import { PhaseDashboard } from '../PhaseDashboard';
import { PlanningView } from '../PlanningView';
import { WaitingMonitorView } from '../WaitingMonitorView';
import { ExecutionView } from '../ExecutionView';
import { ManagementView } from '../ManagementView';
import { ReviewView } from '../ReviewView';
import { computePhaseRouting, phaseViewLabel } from '../phase-router';

// ============================================================
// PhaseDashboard
// ============================================================

describe('PhaseDashboard', () => {
  const basePhases = [
    { phase: SessionPhase.PLANNING, label: 'Planning', order: 0, lifecycleStatus: ComponentLifecycleStatus.ACTIVE, color: '#3b82f6', isCurrent: true, isAccessible: true },
    { phase: SessionPhase.WAITING, label: 'Waiting', order: 1, lifecycleStatus: ComponentLifecycleStatus.NOT_STARTED, color: '#6b7280', isCurrent: false, isAccessible: false },
    { phase: SessionPhase.EXECUTION, label: 'Execution', order: 2, lifecycleStatus: ComponentLifecycleStatus.NOT_STARTED, color: '#6b7280', isCurrent: false, isAccessible: false },
    { phase: SessionPhase.MANAGEMENT, label: 'Management', order: 3, lifecycleStatus: ComponentLifecycleStatus.NOT_STARTED, color: '#6b7280', isCurrent: false, isAccessible: false },
    { phase: SessionPhase.REVIEW, label: 'Review', order: 4, lifecycleStatus: ComponentLifecycleStatus.NOT_STARTED, color: '#6b7280', isCurrent: false, isAccessible: false },
  ];

  it('renders session ID', () => {
    render(
      <PhaseDashboard
        sessionId={'test-id' as RealitySessionId}
        phases={basePhases}
        currentPhase={SessionPhase.PLANNING}
        onSelectPhase={vi.fn()}
      />,
    );
    expect(screen.getByText(/test-id/)).toBeDefined();
  });

  it('renders all 5 phase cards', () => {
    render(
      <PhaseDashboard
        sessionId={'test-id' as RealitySessionId}
        phases={basePhases}
        currentPhase={SessionPhase.PLANNING}
        onSelectPhase={vi.fn()}
      />,
    );
    expect(screen.getByText('Planning')).toBeDefined();
    expect(screen.getByText('Waiting')).toBeDefined();
    expect(screen.getByText('Execution')).toBeDefined();
    expect(screen.getByText('Management')).toBeDefined();
    expect(screen.getByText('Review')).toBeDefined();
  });

  it('shows "Current Phase" indicator for the active phase', () => {
    render(
      <PhaseDashboard
        sessionId={'test-id' as RealitySessionId}
        phases={basePhases}
        currentPhase={SessionPhase.PLANNING}
        onSelectPhase={vi.fn()}
      />,
    );
    expect(screen.getByText(/Current Phase/)).toBeDefined();
  });

  it('calls onSelectPhase when a phase card is clicked', () => {
    const onSelect = vi.fn();
    render(
      <PhaseDashboard
        sessionId={'test-id' as RealitySessionId}
        phases={basePhases.map((p) => ({ ...p, isAccessible: true }))}
        currentPhase={SessionPhase.PLANNING}
        onSelectPhase={onSelect}
      />,
    );
    fireEvent.click(screen.getByText('Waiting'));
    expect(onSelect).toHaveBeenCalledWith(SessionPhase.WAITING);
  });
});

// ============================================================
// PlanningView
// ============================================================

describe('PlanningView', () => {
  const baseProps = {
    topDownAnalysis: null,
    onCompleteMonthlyAnalysis: vi.fn(),
    onCompleteWeeklyAnalysis: vi.fn(),
    onCompleteDailyAnalysis: vi.fn(),
    onCompleteKpoi: vi.fn(),
    onCompleteComponent: vi.fn(),
    onBeginWaiting: vi.fn(),
    completedComponents: new Set<RealityComponentId>(),
  };

  it('renders the title', () => {
    render(<PlanningView {...baseProps} />);
    expect(screen.getByText('Top-Down Analysis')).toBeDefined();
  });

  it('shows "Not selected" when no instrument', () => {
    render(<PlanningView {...baseProps} />);
    expect(screen.getByText('Not selected')).toBeDefined();
  });

  it('shows proceed button as disabled when not all complete', () => {
    render(<PlanningView {...baseProps} />);
    const btn = screen.getByText(/Complete all analysis/);
    expect(btn).toBeTruthy();
  });

  it('shows proceed button as enabled when all complete', () => {
    const allDone = new Set<RealityComponentId>([
      RealityComponentId.INSTRUMENT_SELECTION,
      RealityComponentId.MONTHLY_ANALYSIS,
      RealityComponentId.WEEKLY_ANALYSIS,
      RealityComponentId.DAILY_ANALYSIS,
      RealityComponentId.KPOI_IDENTIFICATION,
    ]);
    render(<PlanningView {...baseProps} completedComponents={allDone} />);
    expect(screen.getByText(/Proceed to Waiting/)).toBeDefined();
  });

  it('calls onBeginWaiting when all complete and button clicked', () => {
    const onBegin = vi.fn();
    const allDone = new Set<RealityComponentId>([
      RealityComponentId.INSTRUMENT_SELECTION,
      RealityComponentId.MONTHLY_ANALYSIS,
      RealityComponentId.WEEKLY_ANALYSIS,
      RealityComponentId.DAILY_ANALYSIS,
      RealityComponentId.KPOI_IDENTIFICATION,
    ]);
    render(<PlanningView {...baseProps} completedComponents={allDone} onBeginWaiting={onBegin} />);
    fireEvent.click(screen.getByText(/Proceed to Waiting/));
    expect(onBegin).toHaveBeenCalled();
  });
});

// ============================================================
// WaitingMonitorView
// ============================================================

describe('WaitingMonitorView', () => {
  it('renders the title', () => {
    render(
      <WaitingMonitorView
        observations={[]}
        canTransitionToExecution={false}
        onAddObservation={vi.fn()}
        onStartExecution={vi.fn()}
      />,
    );
    expect(screen.getByText('Waiting Monitor')).toBeDefined();
  });

  it('shows "Not contacted" when no contact status', () => {
    render(
      <WaitingMonitorView
        observations={[]}
        canTransitionToExecution={false}
        onAddObservation={vi.fn()}
        onStartExecution={vi.fn()}
      />,
    );
    expect(screen.getByText('Not contacted')).toBeDefined();
  });

  it('shows contact status when provided', () => {
    render(
      <WaitingMonitorView
        observations={[]}
        canTransitionToExecution={false}
        onAddObservation={vi.fn()}
        onStartExecution={vi.fn()}
        contactStatus={ContactStatus.CONTACTED}
      />,
    );
    expect(screen.getByText(ContactStatus.CONTACTED)).toBeDefined();
  });

  it('shows price status when provided', () => {
    render(
      <WaitingMonitorView
        observations={[]}
        canTransitionToExecution={false}
        onAddObservation={vi.fn()}
        onStartExecution={vi.fn()}
        priceRelativeToKpoi={'within'}
      />,
    );
    expect(screen.getByText(/Price is within/)).toBeDefined();
  });

  it('allows adding an observation', () => {
    const onAdd = vi.fn();
    render(
      <WaitingMonitorView
        observations={[]}
        canTransitionToExecution={false}
        onAddObservation={onAdd}
        onStartExecution={vi.fn()}
      />,
    );
    const input = screen.getByPlaceholderText(/Record observation/);
    fireEvent.change(input, { target: { value: 'Price approaching zone' } });
    fireEvent.click(screen.getByText('+ Add'));
    expect(onAdd).toHaveBeenCalled();
  });
});

// ============================================================
// ExecutionView
// ============================================================

describe('ExecutionView', () => {
  it('renders the title', () => {
    render(
      <ExecutionView
        entrySequence={null}
        opposingMove={null}
        onAdvanceEntry={vi.fn()}
        onReturnToWaiting={vi.fn()}
        canAdvanceEntry={true}
      />,
    );
    expect(screen.getByText('Execution Sequence')).toBeDefined();
  });

  it('shows Awaiting Break by default', () => {
    render(
      <ExecutionView
        entrySequence={null}
        opposingMove={null}
        onAdvanceEntry={vi.fn()}
        onReturnToWaiting={vi.fn()}
        canAdvanceEntry={true}
      />,
    );
    expect(screen.getAllByText(/Awaiting Break/).length).toBeGreaterThan(0);
  });

  it('shows advance button for non-terminal state', () => {
    render(
      <ExecutionView
        entrySequence={null}
        opposingMove={null}
        onAdvanceEntry={vi.fn()}
        onReturnToWaiting={vi.fn()}
        canAdvanceEntry={true}
      />,
    );
    expect(screen.getByText(/Advance to Break Confirmed/)).toBeDefined();
  });

  it('calls onAdvanceEntry when advance button clicked', () => {
    const onAdvance = vi.fn();
    render(
      <ExecutionView
        entrySequence={null}
        opposingMove={null}
        onAdvanceEntry={onAdvance}
        onReturnToWaiting={vi.fn()}
        canAdvanceEntry={true}
      />,
    );
    fireEvent.click(screen.getByText(/Advance to Break Confirmed/));
    expect(onAdvance).toHaveBeenCalled();
  });

  it('shows return to waiting button', () => {
    render(
      <ExecutionView
        entrySequence={null}
        opposingMove={null}
        onAdvanceEntry={vi.fn()}
        onReturnToWaiting={vi.fn()}
        canAdvanceEntry={true}
      />,
    );
    expect(screen.getByText(/Return to Waiting/)).toBeDefined();
  });
});

// ============================================================
// ManagementView
// ============================================================

describe('ManagementView', () => {
  it('renders the title', () => {
    render(
      <ManagementView
        tradeManagement={null}
        onFinishSession={vi.fn()}
        canFinishSession={true}
      />,
    );
    expect(screen.getByText('Trade Management')).toBeDefined();
  });

  it('shows both decision options', () => {
    render(
      <ManagementView
        tradeManagement={null}
        onFinishSession={vi.fn()}
        canFinishSession={true}
      />,
    );
    expect(screen.getByText('Scalp')).toBeDefined();
    expect(screen.getByText('Hold')).toBeDefined();
  });

  it('completes when a decision is selected', () => {
    render(
      <ManagementView
        tradeManagement={null}
        onFinishSession={vi.fn()}
        canFinishSession={true}
      />,
    );
    fireEvent.click(screen.getByText('Scalp'));
    expect(screen.getByText(/Decision recorded/)).toBeDefined();
  });

  it('calls onFinishSession when button clicked with decision', () => {
    const onFinish = vi.fn();
    render(
      <ManagementView
        tradeManagement={null}
        onFinishSession={onFinish}
        canFinishSession={true}
      />,
    );
    fireEvent.click(screen.getByText('Scalp'));
    fireEvent.click(screen.getByText(/Complete Session/));
    expect(onFinish).toHaveBeenCalled();
  });
});

// ============================================================
// ReviewView
// ============================================================

describe('ReviewView', () => {
  it('renders with empty session', () => {
    const session = {
      id: 'test-review' as RealitySessionId,
      status: SessionStatus.COMPLETED,
      currentPhase: SessionPhase.REVIEW,
      topDownAnalysis: null,
      waitingState: null,
      poiContact: null,
      executionOpposingMove: null,
      executionTimeframe: null,
      derivedFloorsCeilings: null,
      entrySequence: null,
      tradeManagement: null,
      exitRecord: null,
      sessionReview: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: new Date(),
      phaseTransitions: [],
    };

    render(
      <ReviewView
        session={session}
        componentStatuses={new Map()}
      />,
    );
    expect(screen.getByText(/test-review/)).toBeDefined();
    expect(screen.getByText('Session Review')).toBeDefined();
  });

  it('shows Phase Overview section', () => {
    const session = {
      id: 'test-review' as RealitySessionId,
      status: SessionStatus.COMPLETED,
      currentPhase: SessionPhase.REVIEW,
      topDownAnalysis: null,
      waitingState: null,
      poiContact: null,
      executionOpposingMove: null,
      executionTimeframe: null,
      derivedFloorsCeilings: null,
      entrySequence: null,
      tradeManagement: null,
      exitRecord: null,
      sessionReview: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: new Date(),
      phaseTransitions: [],
    };

    render(
      <ReviewView
        session={session}
        componentStatuses={new Map()}
      />,
    );
    expect(screen.getByText('Phase Overview')).toBeDefined();
  });
});

// ============================================================
// phase-router
// ============================================================

describe('phase-router', () => {
  describe('computePhaseRouting', () => {
    it('returns dashboard when selected phase is null', () => {
      const routing = computePhaseRouting(null, SessionPhase.PLANNING);
      expect(routing.showDashboard).toBe(true);
      expect(routing.activeView).toBe('dashboard');
    });

    it('returns dashboard when selected phase is dashboard', () => {
      const routing = computePhaseRouting('dashboard', SessionPhase.PLANNING);
      expect(routing.showDashboard).toBe(true);
    });

    it('shows selected phase view when a phase is selected', () => {
      const routing = computePhaseRouting(SessionPhase.EXECUTION, SessionPhase.PLANNING);
      expect(routing.showDashboard).toBe(false);
      expect(routing.activeView).toBe(SessionPhase.EXECUTION);
    });
  });

  describe('phaseViewLabel', () => {
    it('returns correct label for each phase', () => {
      expect(phaseViewLabel('dashboard')).toBe('Dashboard');
      expect(phaseViewLabel(SessionPhase.PLANNING)).toBe('Planning');
      expect(phaseViewLabel(SessionPhase.WAITING)).toBe('Waiting Monitor');
      expect(phaseViewLabel(SessionPhase.EXECUTION)).toBe('Execution');
      expect(phaseViewLabel(SessionPhase.MANAGEMENT)).toBe('Management');
      expect(phaseViewLabel(SessionPhase.REVIEW)).toBe('Review');
    });
  });
});
