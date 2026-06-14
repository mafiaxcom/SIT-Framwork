import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ImportExportPanel } from '../components/persistence/ImportExportPanel';

describe('ImportExportPanel', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders export and import sections', () => {
    render(
      <ImportExportPanel
        onExportData={() => '{}'}
        onImportData={() => true}
      />,
    );
    expect(screen.getByText('Export')).toBeTruthy();
    expect(screen.getAllByText('Import').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByLabelText('Export data as JSON')).toBeTruthy();
  });

  it('calls onExportData when Export button is clicked', () => {
    // createObjectURL is not available in jsdom, so the export
    // button click will trigger the data fetch at least.
    const onExportData = vi.fn(() => '{"version":2,"drafts":{}}');
    render(
      <ImportExportPanel
        onExportData={onExportData}
        onImportData={() => true}
      />,
    );
    const exportBtn = screen.getByLabelText('Export data as JSON');
    fireEvent.click(exportBtn);
    expect(onExportData).toHaveBeenCalled();
  });

  it('shows error when importing empty text', () => {
    render(
      <ImportExportPanel
        onExportData={() => '{}'}
        onImportData={() => true}
      />,
    );
    const importBtn = screen.getByLabelText('Import pasted data');
    fireEvent.click(importBtn);
    expect(screen.getByText(/Paste JSON data/)).toBeTruthy();
  });

  it('shows validation error for invalid JSON', () => {
    render(
      <ImportExportPanel
        onExportData={() => '{}'}
        onImportData={() => true}
        onError={vi.fn()}
      />,
    );
    const textarea = screen.getByLabelText('Import data text area');
    fireEvent.change(textarea, { target: { value: 'not-json' } });
    const importBtn = screen.getByLabelText('Import pasted data');
    fireEvent.click(importBtn);
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('calls onImportData with valid JSON', () => {
    const onImportData = vi.fn(() => true);
    const validJson = JSON.stringify({ version: 2, drafts: {} });
    render(
      <ImportExportPanel
        onExportData={() => '{}'}
        onImportData={onImportData}
      />,
    );
    const textarea = screen.getByLabelText('Import data text area');
    fireEvent.change(textarea, { target: { value: validJson } });
    const importBtn = screen.getByLabelText('Import pasted data');
    fireEvent.click(importBtn);
    expect(onImportData).toHaveBeenCalledWith(validJson);
  });

  it('shows success message after successful import', () => {
    render(
      <ImportExportPanel
        onExportData={() => '{}'}
        onImportData={() => true}
      />,
    );
    const textarea = screen.getByLabelText('Import data text area');
    fireEvent.change(textarea, { target: { value: JSON.stringify({ version: 2, drafts: {} }) } });
    fireEvent.click(screen.getByLabelText('Import pasted data'));
    expect(screen.getByText(/completed successfully/)).toBeTruthy();
  });

  it('shows failure message when import returns false', () => {
    render(
      <ImportExportPanel
        onExportData={() => '{}'}
        onImportData={() => false}
      />,
    );
    const textarea = screen.getByLabelText('Import data text area');
    fireEvent.change(textarea, { target: { value: JSON.stringify({ version: 2, drafts: {} }) } });
    fireEvent.click(screen.getByLabelText('Import pasted data'));
    expect(screen.getByText(/failed/)).toBeTruthy();
  });

  it('calls onError when import validation fails', () => {
    const onError = vi.fn();
    render(
      <ImportExportPanel
        onExportData={() => '{}'}
        onImportData={() => true}
        onError={onError}
      />,
    );
    const textarea = screen.getByLabelText('Import data text area');
    fireEvent.change(textarea, { target: { value: 'bad-json' } });
    fireEvent.click(screen.getByLabelText('Import pasted data'));
    expect(onError).toHaveBeenCalled();
  });

  it('loads file through hidden input', () => {
    render(
      <ImportExportPanel
        onExportData={() => '{}'}
        onImportData={() => true}
      />,
    );
    const fileInput = screen.getByLabelText('Load JSON file').querySelector('input');
    expect(fileInput).toBeTruthy();
    expect(fileInput?.getAttribute('accept')).toBe('.json');
  });

  it('clears status message when Clear button is clicked', () => {
    render(
      <ImportExportPanel
        onExportData={() => '{}'}
        onImportData={() => true}
      />,
    );
    const textarea = screen.getByLabelText('Import data text area');
    fireEvent.change(textarea, { target: { value: JSON.stringify({ version: 2, drafts: {} }) } });
    fireEvent.click(screen.getByLabelText('Import pasted data'));
    expect(screen.getByText(/completed successfully/)).toBeTruthy();
    const clearBtn = screen.getByLabelText('Clear status message');
    fireEvent.click(clearBtn);
    expect(screen.queryByText(/completed successfully/)).toBeNull();
  });
});
