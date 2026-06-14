import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Layout } from '../components/Layout';
import { renderWithState } from './test-utils';

function renderLayout(props: React.ComponentProps<typeof Layout>) {
  return renderWithState(<Layout {...props} />, {
    presOverrides: {
      navigation: { currentView: 'session-selector', sidebarVisible: true },
    },
  });
}

describe('Layout — Header', () => {
  it('renders the app title', () => {
    renderLayout({ children: <div>content</div> });
    expect(screen.getByText('SIT')).toBeTruthy();
  });

  it('renders the subtitle', () => {
    renderLayout({ children: <div>content</div> });
    expect(screen.getByText('Trading Process Application')).toBeTruthy();
  });

  it('renders badge for session-selector', () => {
    renderWithState(<Layout><div>content</div></Layout>, {
      presOverrides: {
        navigation: { currentView: 'session-selector', sidebarVisible: true },
      },
    });
    expect(screen.getByText('Sessions')).toBeTruthy();
  });

  it('renders badge for workflow', () => {
    renderWithState(<Layout><div>content</div></Layout>, {
      presOverrides: {
        navigation: { currentView: 'workflow', sidebarVisible: true },
      },
    });
    expect(screen.getByText('Workflow')).toBeTruthy();
  });

  it('renders badge for session-review', () => {
    renderWithState(<Layout><div>content</div></Layout>, {
      presOverrides: {
        navigation: { currentView: 'session-review', sidebarVisible: true },
      },
    });
    expect(screen.getByText('Session Review')).toBeTruthy();
  });
});

describe('Layout — Footer', () => {
  it('renders the footer disclaimer', () => {
    renderLayout({ children: <div>content</div> });
    const [first, second] = screen.getAllByText(/Trading Process Application/);
    expect(first).toBeTruthy();
    expect(second).toBeTruthy();
    expect(screen.getByText(/Not financial advice/)).toBeTruthy();
  });
});

describe('Layout — Back Button', () => {
  it('shows back button when showBackButton is true', () => {
    renderLayout({
      children: <div>content</div>,
      showBackButton: true,
      onBackToSessions: () => {},
    });
    expect(screen.getByText('← Back to Sessions')).toBeTruthy();
  });

  it('hides back button when showBackButton is false', () => {
    renderLayout({ children: <div>content</div> });
    expect(screen.queryByText('← Back to Sessions')).toBeNull();
  });

  it('calls onBackToSessions when back button is clicked and no unsaved changes', () => {
    const onBack = vi.fn();
    renderLayout({
      children: <div>content</div>,
      showBackButton: true,
      onBackToSessions: onBack,
    });
    fireEvent.click(screen.getByText('← Back to Sessions'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('shows confirmation dialog when unsaved changes exist', () => {
    const onBack = vi.fn();
    renderWithState(<Layout showBackButton={true} onBackToSessions={onBack}><div>content</div></Layout>, {
      presOverrides: {
        navigation: { currentView: 'workflow', sidebarVisible: true },
        stepPanels: {
          step1: {
            formData: { test: 'data' },
            isDirty: true,
            isSubmitting: false,
            showValidationErrors: false,
            lastSubmissionStatus: 'none',
            isExpanded: false,
            activeTab: '',
          },
        },
      },
    });
    fireEvent.click(screen.getByText('← Back to Sessions'));
    expect(screen.getByText('Unsaved Changes')).toBeTruthy();
    expect(screen.getByText(/discard them/)).toBeTruthy();
    expect(onBack).not.toHaveBeenCalled();
  });

  it('calls onBackToSessions after confirming discard', () => {
    const onBack = vi.fn();
    renderWithState(<Layout showBackButton={true} onBackToSessions={onBack}><div>content</div></Layout>, {
      presOverrides: {
        navigation: { currentView: 'workflow', sidebarVisible: true },
        stepPanels: {
          step1: {
            formData: { test: 'data' },
            isDirty: true,
            isSubmitting: false,
            showValidationErrors: false,
            lastSubmissionStatus: 'none',
            isExpanded: false,
            activeTab: '',
          },
        },
      },
    });
    fireEvent.click(screen.getByText('← Back to Sessions'));
    fireEvent.click(screen.getByText('Discard Changes'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('cancels back navigation when cancel is clicked', () => {
    const onBack = vi.fn();
    renderWithState(<Layout showBackButton={true} onBackToSessions={onBack}><div>content</div></Layout>, {
      presOverrides: {
        navigation: { currentView: 'workflow', sidebarVisible: true },
        stepPanels: {
          step1: {
            formData: { test: 'data' },
            isDirty: true,
            isSubmitting: false,
            showValidationErrors: false,
            lastSubmissionStatus: 'none',
            isExpanded: false,
            activeTab: '',
          },
        },
      },
    });
    fireEvent.click(screen.getByText('← Back to Sessions'));
    fireEvent.click(screen.getByText('Stay'));
    expect(onBack).not.toHaveBeenCalled();
    expect(screen.queryByText('Unsaved Changes')).toBeNull();
  });
});

describe('Layout — Invalidation Banner', () => {
  it('does not show invalidation banner when no invalidation', () => {
    renderLayout({ children: <div>content</div> });
    expect(screen.queryByText(/Steps have been invalidated/)).toBeNull();
  });

  it('shows invalidation banner when invalidation is pending', () => {
    renderWithState(<Layout><div>content</div></Layout>, {
      presOverrides: {
        navigation: { currentView: 'workflow', sidebarVisible: true },
      },
      appOverrides: {
        invalidation: { isPending: true, invalidatedStepIds: [], sourceStepId: null },
      },
    });
    expect(screen.getByText(/Steps have been invalidated/)).toBeTruthy();
  });

  it('shows invalidation banner with step count', () => {
    renderWithState(<Layout><div>content</div></Layout>, {
      presOverrides: {
        navigation: { currentView: 'workflow', sidebarVisible: true },
      },
      appOverrides: {
        invalidation: {
          isPending: true,
          invalidatedStepIds: ['step3', 'step4', 'step5'],
          sourceStepId: 'step2',
        },
      },
    });
    expect(screen.getByText(/Steps have been invalidated/)).toBeTruthy();
    expect(screen.getByText(/3 steps affected/)).toBeTruthy();
  });

  it('shows invalidation banner with singular step count', () => {
    renderWithState(<Layout><div>content</div></Layout>, {
      presOverrides: {
        navigation: { currentView: 'workflow', sidebarVisible: true },
      },
      appOverrides: {
        invalidation: {
          isPending: true,
          invalidatedStepIds: ['step3'],
          sourceStepId: 'step2',
        },
      },
    });
    expect(screen.getByText(/1 step affected/)).toBeTruthy();
  });
});
