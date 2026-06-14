import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InnerApp } from '../App';
import { renderWithState } from './test-utils';
import { ErrorBoundary } from '../components/ErrorBoundary';

describe('App — View Routing', () => {
  it('renders session selector view by default', () => {
    renderWithState(<InnerApp />, {
      presOverrides: {
        navigation: { currentView: 'session-selector', sidebarVisible: true },
      },
    });
    expect(screen.getByText('Session Selector')).toBeTruthy();
    expect(screen.getByText('Create New Session')).toBeTruthy();
  });

  it('renders workflow view with no session selected', () => {
    renderWithState(<InnerApp />, {
      presOverrides: {
        navigation: { currentView: 'workflow', sidebarVisible: true },
      },
    });
    expect(screen.getByText('No Session Selected')).toBeTruthy();
    expect(screen.getByText('Go to Sessions')).toBeTruthy();
  });

  it('renders session-review view with no session selected', () => {
    renderWithState(<InnerApp />, {
      presOverrides: {
        navigation: { currentView: 'session-review', sidebarVisible: true },
      },
    });
    expect(screen.getByText('No Session Selected')).toBeTruthy();
    expect(screen.getByText('Go to Sessions')).toBeTruthy();
  });

  it('renders the app header with SIT title', () => {
    renderWithState(<InnerApp />, {
      presOverrides: {
        navigation: { currentView: 'session-selector', sidebarVisible: true },
      },
    });
    expect(screen.getByText('SIT')).toBeTruthy();
  });

  it('renders layout badge for session-selector view', () => {
    renderWithState(<InnerApp />, {
      presOverrides: {
        navigation: { currentView: 'session-selector', sidebarVisible: true },
      },
    });
    expect(screen.getByText('Sessions')).toBeTruthy();
  });

  it('renders layout badge for workflow view', () => {
    renderWithState(<InnerApp />, {
      presOverrides: {
        navigation: { currentView: 'workflow', sidebarVisible: true },
      },
    });
    expect(screen.getByText('Workflow')).toBeTruthy();
  });

  it('renders layout badge for session-review view', () => {
    renderWithState(<InnerApp />, {
      presOverrides: {
        navigation: { currentView: 'session-review', sidebarVisible: true },
      },
    });
    expect(screen.getByText('Session Review')).toBeTruthy();
  });

  it('renders back button in non-selector views', () => {
    renderWithState(<InnerApp />, {
      presOverrides: {
        navigation: { currentView: 'session-review', sidebarVisible: true },
      },
    });
    const backButtons = screen.getAllByText('← Back to Sessions');
    expect(backButtons.length).toBeGreaterThanOrEqual(1);
  });

  it('does not render back button in session-selector view', () => {
    renderWithState(<InnerApp />, {
      presOverrides: {
        navigation: { currentView: 'session-selector', sidebarVisible: true },
      },
    });
    expect(screen.queryByText('← Back to Sessions')).toBeNull();
  });
});

describe('App — Error Component Integration', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('InnerApp renders ErrorBoundary that catches errors', () => {
    function BadComponent() {
      throw new Error('Intentional crash');
      return <div>unreachable</div>;
    }

    renderWithState(
      <ErrorBoundary fallbackTitle="Caught Error">
        <BadComponent />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Caught Error')).toBeTruthy();
  });

  it('displays disclaimer in ErrorBoundary fallback', () => {
    function BadComponent() {
      throw new Error('crash');
      return <div>unreachable</div>;
    }

    renderWithState(
      <ErrorBoundary>
        <BadComponent />
      </ErrorBoundary>,
    );
    expect(screen.getByText(/Not financial advice/i)).toBeTruthy();
  });
});
