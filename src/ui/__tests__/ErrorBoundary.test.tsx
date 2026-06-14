import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ErrorBoundary } from '../components/ErrorBoundary';

// Component that throws on render
function ThrowComponent({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Test error');
  }
  return <div>Normal render</div>;
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    // Prevent vitest from catching the error
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('renders children when no error occurs', () => {
    render(
      <ErrorBoundary>
        <div>Child content</div>
      </ErrorBoundary>,
    );
    expect(screen.getByText('Child content')).toBeTruthy();
  });

  it('renders fallback UI when child throws', () => {
    render(
      <ErrorBoundary>
        <ThrowComponent shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Something went wrong')).toBeTruthy();
  });

  it('shows retry button on error', () => {
    render(
      <ErrorBoundary>
        <ThrowComponent shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Retry')).toBeTruthy();
  });

  it('recovers after retry when error stops', async () => {
    const { rerender } = render(
      <ErrorBoundary>
        <ThrowComponent shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Something went wrong')).toBeTruthy();

    // First re-render with a non-throwing child so that when Retry
    // resets the error state the child does not immediately re-throw.
    rerender(
      <ErrorBoundary>
        <ThrowComponent shouldThrow={false} />
      </ErrorBoundary>,
    );

    // Now click retry — resets hasError → renders children → no throw
    fireEvent.click(screen.getByText('Retry'));
    expect(screen.getByText('Normal render')).toBeTruthy();
  });

  it('uses custom fallback title and message', () => {
    render(
      <ErrorBoundary fallbackTitle="Custom Error" fallbackMessage="Custom message">
        <ThrowComponent shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Custom Error')).toBeTruthy();
    expect(screen.getByText('Custom message')).toBeTruthy();
  });

  it('shows Return to Sessions button when onReturnToSessions is provided', () => {
    render(
      <ErrorBoundary onReturnToSessions={() => {}}>
        <ThrowComponent shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Return to Sessions')).toBeTruthy();
  });

  it('calls onReturnToSessions when Return to Sessions button is clicked', () => {
    const onReturn = vi.fn();
    render(
      <ErrorBoundary onReturnToSessions={onReturn}>
        <ThrowComponent shouldThrow={true} />
      </ErrorBoundary>,
    );
    fireEvent.click(screen.getByText('Return to Sessions'));
    expect(onReturn).toHaveBeenCalledTimes(1);
  });

  it('shows both Retry and Return to Sessions buttons in error state', () => {
    render(
      <ErrorBoundary onReturnToSessions={() => {}}>
        <ThrowComponent shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Retry')).toBeTruthy();
    expect(screen.getByText('Return to Sessions')).toBeTruthy();
  });

  it('shows application disclaimer in error state', () => {
    render(
      <ErrorBoundary>
        <ThrowComponent shouldThrow={true} />
      </ErrorBoundary>,
    );
    const matches = screen.getAllByText(/workflow enforcement tool/i);
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Not financial advice/i)).toBeTruthy();
  });

  it('renders with accessible button labels', () => {
    render(
      <ErrorBoundary onReturnToSessions={() => {}}>
        <ThrowComponent shouldThrow={true} />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('button', { name: /retry/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /return to session selector/i })).toBeTruthy();
  });
});
