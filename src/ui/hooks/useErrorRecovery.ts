import { useCallback } from 'react';
import { useApp } from '../context/StateContext';
import type { ErrorLogEntry } from '../../state';

export interface UseErrorRecoveryReturn {
  errors: ErrorLogEntry[];
  hasActiveErrors: boolean;
  activeErrors: ErrorLogEntry[];
  hasFatalErrors: boolean;
  hasRecoverableErrors: boolean;
  dismissError: (id: string) => void;
  clearAllErrors: () => void;
  retryLastAction: () => void;
  resetViewState: () => void;
  getErrorsBySeverity: (severity: string) => ErrorLogEntry[];
}

export function useErrorRecovery(): UseErrorRecoveryReturn {
  const {
    errors,
    dismissError,
    dismissAllErrors,
    clearError,
    clearErrorLog,
    setView,
  } = useApp();

  const dismissErrorFn = useCallback(
    (id: string) => {
      dismissError(id);
    },
    [dismissError],
  );

  const clearAllErrors = useCallback(() => {
    clearError();
    clearErrorLog();
  }, [clearError, clearErrorLog]);

  const retryLastAction = useCallback(() => {
    clearError();
  }, [clearError]);

  const resetViewState = useCallback(() => {
    clearAllErrors();
    setView('session-selector');
  }, [clearAllErrors, setView]);

  const hasActiveErrors = errors.length > 0;
  const activeErrors = errors;
  const hasFatalErrors = errors.some((e) => e.severity === 'FATAL');
  const hasRecoverableErrors = errors.some((e) => e.recoverable);

  const getErrorsBySeverity = useCallback(
    (severity: string) => errors.filter((e) => e.severity === severity),
    [errors],
  );

  return {
    errors,
    hasActiveErrors,
    activeErrors,
    hasFatalErrors,
    hasRecoverableErrors,
    dismissError: dismissErrorFn,
    clearAllErrors,
    retryLastAction,
    resetViewState,
    getErrorsBySeverity,
  };
}
