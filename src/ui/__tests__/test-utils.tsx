import React from 'react';
import { render, type RenderResult } from '@testing-library/react';
import { StateProvider } from '../context/StateContext';
import { StateManager } from '../../state';
import { SearchProvider } from '../../search/SearchProvider';
import { KeyboardShortcutProvider } from '../../search/KeyboardShortcutProvider';
import type { ApplicationState, PresentationState } from '../../state';
import type { Command, Query, QueryResult, Result, ApplicationError } from '../../application';
import {
  createInitialApplicationState,
  createInitialPresentationState,
} from '../../state';
import { ApplicationError as AppError, ErrorCategory, ErrorSeverity } from '../../application/errors';

export type PartialStateOverrides = Partial<{
  applicationState: Partial<ApplicationState>;
  presentationState: Partial<PresentationState>;
}>;

/**
 * Create a minimal mock command dispatcher.
 * All commands return success by default with null data.
 */
function createMockCommandDispatcher(): (command: Command) => Result<unknown, ApplicationError> {
  return () => ({ success: true, data: null });
}

/**
 * Create a minimal mock query dispatcher.
 * All queries return a failure result so that manager.initialize()
 * returns early without dispatching LOAD_SESSION (which overwrites
 * lastOperation with { status: 'success' }).
 */
function createMockQueryDispatcher(): (query: Query) => QueryResult {
  return () => ({ success: false, error: new AppError('MOCK', 'mock query', 'mock', 500, ErrorCategory.SYSTEM_ERROR, ErrorSeverity.ERROR, false) } as QueryResult);
}

/**
 * Create a StateManager with optional overridden initial states and
 * optional custom dispatchers.
 */
export function createTestStateManager(
  appOverrides?: Partial<ApplicationState>,
  presOverrides?: Partial<PresentationState>,
  commandDispatcher?: (command: Command) => Result<unknown, ApplicationError>,
  queryDispatcher?: (query: Query) => QueryResult,
): StateManager {
  const manager = new StateManager({
    commandDispatcher: commandDispatcher ?? createMockCommandDispatcher(),
    queryDispatcher: queryDispatcher ?? createMockQueryDispatcher(),
  });

  // Apply overrides by accessing internal state via dispatch actions
  if (appOverrides || presOverrides) {
    const appState: ApplicationState = {
      ...createInitialApplicationState(),
      ...(appOverrides ?? {}),
      workArea: {
        stepId: null,
        isValidating: false,
        validationResults: [],
        lastCompletedStepId: null,
        ...((appOverrides?.workArea as object) ?? {}),
      },
      invalidation: {
        isPending: false,
        invalidatedStepIds: [],
        sourceStepId: null,
        ...((appOverrides?.invalidation as object) ?? {}),
      },
      scoring: {
        isComputing: false,
        currentScore: null,
        ...((appOverrides?.scoring as object) ?? {}),
      },
    };

    const presState: PresentationState = {
      ...createInitialPresentationState(),
      ...(presOverrides ?? {}),
      navigation: {
        currentView: 'session-selector',
        sidebarVisible: true,
        ...((presOverrides?.navigation as object) ?? {}),
      },
      stepPanels: {
        ...((presOverrides?.stepPanels as Record<string, unknown>) ?? {}),
      },
      journalPanel: {
        isOpen: false,
        activeTab: 'reflection',
        ...((presOverrides?.journalPanel as object) ?? {}),
      },
      scoreDisplay: {
        showBreakdown: false,
        highlightedStepId: null,
        ...((presOverrides?.scoreDisplay as object) ?? {}),
      },
    };

    // Override state by using a private-like accessor
    // We use Object.assign on the internal state references
    const appStateRef = (manager as unknown as { appState: ApplicationState }).appState;
    const presStateRef = (manager as unknown as { presState: PresentationState }).presState;

    if (appStateRef && presStateRef) {
      Object.assign(appStateRef, appState);
      Object.assign(presStateRef, presState);
      const notify = (manager as unknown as { notify: () => void }).notify;
      if (notify) notify.call(manager);
    }
  }

  return manager;
}

/**
 * Render a component wrapped in StateProvider with a test StateManager.
 */
export function renderWithState(
  ui: React.ReactElement,
  options?: {
    appOverrides?: Partial<ApplicationState>;
    presOverrides?: Partial<PresentationState>;
    commandDispatcher?: (command: Command) => Result<unknown, ApplicationError>;
    queryDispatcher?: (query: Query) => QueryResult;
  },
): RenderResult & { manager: StateManager } {
  const manager = createTestStateManager(
    options?.appOverrides,
    options?.presOverrides,
    options?.commandDispatcher,
    options?.queryDispatcher,
  );

  const result = render(
    <SearchProvider>
      <KeyboardShortcutProvider>
        <StateProvider manager={manager}>
          {ui}
        </StateProvider>
      </KeyboardShortcutProvider>
    </SearchProvider>,
  );

  return { ...result, manager };
}
