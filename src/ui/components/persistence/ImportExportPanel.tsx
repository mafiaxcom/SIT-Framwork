/**
 * ImportExportPanel — allows the user to export all session
 * data as a JSON file and import previously exported data
 * with validation feedback.
 *
 * Accessibility:
 *   - Labels on all interactive elements
 *   - aria-live region for status messages
 *   - role="alert" for error messages
 */

import React, { useCallback, useRef, useState } from 'react';
import { parseEnvelope } from '../../../persistence/validation';
import { CURRENT_SCHEMA_VERSION } from '../../../persistence/types';

export interface ImportExportPanelProps {
  /** Called to serialise the current state for export. */
  onExportData: () => string;
  /** Called with a validated envelope string to import. */
  onImportData: (raw: string) => boolean;
  /** Called to report errors (e.g. pushError). */
  onError?: (code: string, message: string) => void;
  /** Called when an import completes successfully. */
  onImportComplete?: () => void;
}

const panelStyle: React.CSSProperties = {
  padding: '20px',
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  maxWidth: '480px',
};

const headingStyle: React.CSSProperties = {
  margin: '0 0 16px',
  fontSize: '1.1rem',
  fontWeight: 700,
};

const sectionStyle: React.CSSProperties = {
  marginBottom: 20,
};

const sectionTitle: React.CSSProperties = {
  fontSize: '0.9rem',
  fontWeight: 600,
  marginBottom: 8,
  color: '#374151',
};

const btnBase: React.CSSProperties = {
  padding: '8px 16px',
  border: 'none',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '0.85rem',
};

const textareaStyle: React.CSSProperties = {
  width: '100%',
  minHeight: '100px',
  fontSize: '0.8rem',
  fontFamily: 'monospace',
  padding: 8,
  borderRadius: '4px',
  border: '1px solid #d1d5db',
  resize: 'vertical',
  boxSizing: 'border-box',
};

const statusStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  marginTop: 8,
  padding: '6px 10px',
  borderRadius: '4px',
};

const errorStyle: React.CSSProperties = {
  ...statusStyle,
  background: '#fef2f2',
  color: '#b91c1c',
};

const successStyle: React.CSSProperties = {
  ...statusStyle,
  background: '#f0fdf4',
  color: '#166534',
};

export function ImportExportPanel({
  onExportData,
  onImportData,
  onError,
  onImportComplete,
}: ImportExportPanelProps) {
  const [importText, setImportText] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Export ────────────────────────────────────────────

  const handleExport = useCallback(() => {
    try {
      const data = onExportData();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sit-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusMessage({ type: 'success', text: 'Export completed successfully.' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown export error';
      setStatusMessage({ type: 'error', text: msg });
      onError?.('PERSISTENCE_ERROR', `Export failed: ${msg}`);
    }
  }, [onExportData, onError]);

  // ── Import (paste) ────────────────────────────────────

  const handleImport = useCallback(() => {
    const trimmed = importText.trim();
    if (!trimmed) {
      setStatusMessage({ type: 'error', text: 'Paste JSON data before importing.' });
      return;
    }

    // Validate the JSON structure.
    const validation = parseEnvelope(trimmed);
    if (!validation.valid) {
      setStatusMessage({ type: 'error', text: validation.error ?? 'Invalid data format.' });
      onError?.('PERSISTENCE_ERROR', `Import validation failed: ${validation.error}`);
      return;
    }

    // Attempt to import.
    const ok = onImportData(trimmed);
    if (ok) {
      setStatusMessage({ type: 'success', text: 'Import completed successfully.' });
      setImportText('');
      onImportComplete?.();
    } else {
      setStatusMessage({ type: 'error', text: 'Import failed — could not write data.' });
      onError?.('PERSISTENCE_ERROR', 'Import failed during write.');
    }
  }, [importText, onImportData, onError, onImportComplete]);

  // ── Import (file) ─────────────────────────────────────

  const handleFileImport = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        const text = reader.result as string;
        setImportText(text);
        // Auto-validate on file load.
        const validation = parseEnvelope(text);
        if (!validation.valid) {
          setStatusMessage({
            type: 'error',
            text: `File validation: ${validation.error}`,
          });
        } else {
          setStatusMessage({
            type: 'success',
            text: `File loaded (v${CURRENT_SCHEMA_VERSION} format detected). Review and click Import.`,
          });
        }
      };
      reader.onerror = () => {
        setStatusMessage({ type: 'error', text: 'Failed to read the selected file.' });
      };
      reader.readAsText(file);

      // Reset the input so the same file can be re-selected.
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [],
  );

  const handleClearStatus = useCallback(() => {
    setStatusMessage(null);
  }, []);

  return (
    <div style={panelStyle} aria-label="Import / Export panel">
      <h2 style={headingStyle}>Import / Export</h2>

      {/* Export */}
      <div style={sectionStyle}>
        <div style={sectionTitle}>Export</div>
        <p style={{ fontSize: '0.85rem', color: '#6b7280', margin: '0 0 8px' }}>
          Download all session data as a JSON file.
        </p>
        <button
          style={{ ...btnBase, background: '#2563eb', color: '#fff' }}
          onClick={handleExport}
          aria-label="Export data as JSON"
        >
          Export as JSON
        </button>
      </div>

      {/* Import */}
      <div style={sectionStyle}>
        <div style={sectionTitle}>Import</div>
        <p style={{ fontSize: '0.85rem', color: '#6b7280', margin: '0 0 8px' }}>
          Paste previously exported JSON or load a file.
        </p>

        <textarea
          style={textareaStyle}
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder='Paste JSON here, or use "Load File" below…'
          aria-label="Import data text area"
        />

        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <button
            style={{ ...btnBase, background: '#2563eb', color: '#fff' }}
            onClick={handleImport}
            aria-label="Import pasted data"
          >
            Import
          </button>
          <label
            style={{
              ...btnBase,
              background: '#f3f4f6',
              color: '#374151',
              display: 'inline-block',
              cursor: 'pointer',
            }}
            aria-label="Load JSON file"
          >
            Load File
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileImport}
              style={{ display: 'none' }}
            />
          </label>
          {statusMessage && (
            <button
              style={{ ...btnBase, background: 'transparent', color: '#6b7280', fontSize: '0.8rem' }}
              onClick={handleClearStatus}
              aria-label="Clear status message"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Status feedback */}
      {statusMessage && (
        <div
          role="alert"
          style={statusMessage.type === 'error' ? errorStyle : successStyle}
        >
          {statusMessage.text}
        </div>
      )}
    </div>
  );
}
