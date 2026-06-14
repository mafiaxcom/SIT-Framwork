import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { StepActionBar } from '../components/workflow/StepActionBar';

describe('StepActionBar', () => {
  it('renders nothing for LOCKED status', () => {
    const { container } = render(
      <StepActionBar status="LOCKED" isProcessing={false} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders Start Step button for AVAILABLE status', () => {
    const onStartStep = vi.fn();
    render(
      <StepActionBar
        status="AVAILABLE"
        isProcessing={false}
        onStartStep={onStartStep}
      />,
    );
    const btn = screen.getByText('Start Step');
    expect(btn).toBeTruthy();
    fireEvent.click(btn);
    expect(onStartStep).toHaveBeenCalledOnce();
  });

  it('disables Start Step button when processing', () => {
    render(
      <StepActionBar
        status="AVAILABLE"
        isProcessing={true}
        onStartStep={vi.fn()}
      />,
    );
    const btn = screen.getByText('Processing...');
    expect(btn).toBeTruthy();
    expect((btn as HTMLButtonElement).disabled).toBe(true);
  });

  it('renders Complete Step + Abandon for IN_PROGRESS status', () => {
    const onCompleteStep = vi.fn();
    const onAbandonStep = vi.fn();
    render(
      <StepActionBar
        status="IN_PROGRESS"
        isProcessing={false}
        onCompleteStep={onCompleteStep}
        onAbandonStep={onAbandonStep}
      />,
    );
    expect(screen.getByText('Complete Step')).toBeTruthy();
    expect(screen.getByText('Abandon')).toBeTruthy();
  });

  it('triggers complete callback on click', () => {
    const onCompleteStep = vi.fn();
    render(
      <StepActionBar
        status="IN_PROGRESS"
        isProcessing={false}
        onCompleteStep={onCompleteStep}
        onAbandonStep={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText('Complete Step'));
    expect(onCompleteStep).toHaveBeenCalledOnce();
  });

  it('triggers abandon callback on click', () => {
    const onAbandonStep = vi.fn();
    render(
      <StepActionBar
        status="IN_PROGRESS"
        isProcessing={false}
        onCompleteStep={vi.fn()}
        onAbandonStep={onAbandonStep}
      />,
    );
    fireEvent.click(screen.getByText('Abandon'));
    expect(onAbandonStep).toHaveBeenCalledOnce();
  });

  it('disables IN_PROGRESS buttons when processing', () => {
    render(
      <StepActionBar
        status="IN_PROGRESS"
        isProcessing={true}
        onCompleteStep={vi.fn()}
        onAbandonStep={vi.fn()}
      />,
    );
    expect((screen.getByText('Processing...') as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByText('Abandon') as HTMLButtonElement).disabled).toBe(true);
  });

  it('renders Edit button for COMPLETED status', () => {
    const onEditStep = vi.fn();
    render(
      <StepActionBar
        status="COMPLETED"
        isProcessing={false}
        onEditStep={onEditStep}
      />,
    );
    const btn = screen.getByText('Edit');
    expect(btn).toBeTruthy();
    fireEvent.click(btn);
    expect(onEditStep).toHaveBeenCalledOnce();
  });

  it('renders nothing for INVALIDATED status', () => {
    const { container } = render(
      <StepActionBar status="INVALIDATED" isProcessing={false} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('has data-testid on the container', () => {
    render(
      <StepActionBar
        status="AVAILABLE"
        isProcessing={false}
        onStartStep={vi.fn()}
      />,
    );
    expect(screen.getByTestId('step-action-bar')).toBeTruthy();
  });

  it('renders nothing when status is unknown', () => {
    const { container } = render(
      <StepActionBar status="UNKNOWN" isProcessing={false} />,
    );
    expect(container.firstChild).toBeNull();
  });
});
