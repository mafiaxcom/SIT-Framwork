import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import type { Command, CommandCategory } from '../../search/CommandRegistry';
import { getCommandRegistry } from '../../search/CommandRegistry';
import { useSearch } from '../../search/SearchProvider';
import { useShortcuts } from '../../search/KeyboardShortcutProvider';

const CATEGORY_LABELS: Record<CommandCategory, string> = {
  navigation: 'Navigation',
  actions: 'Actions',
  views: 'Views',
  tools: 'Tools',
  search: 'Search',
};

const CATEGORY_COLORS: Record<CommandCategory, string> = {
  navigation: '#3b82f6',
  actions: '#10b981',
  views: '#8b5cf6',
  tools: '#f59e0b',
  search: '#ec4899',
};

interface CommandPaletteProps {
  onClose: () => void;
  onNavigate?: (view: string) => void;
}

export function CommandPalette({ onClose, onNavigate }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { search, indexItem } = useSearch();
  const { setModalOpen } = useShortcuts();

  useEffect(() => {
    setModalOpen('command-palette', true);
    inputRef.current?.focus();
    return () => setModalOpen('command-palette', false);
  }, [setModalOpen]);

  const commands = useMemo(() => {
    const registry = getCommandRegistry();
    return registry.search(query);
  }, [query]);

  // Also search via the search engine
  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    return search({ text: query, limit: 5 });
  }, [query, search]);

  const hasResults = commands.length > 0 || searchResults.length > 0;

  const totalItems = commands.length + (searchResults.length > 0 ? 1 : 0) + searchResults.length;

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const executeCommand = useCallback(
    (cmd: Command) => {
      cmd.action();
      if (onNavigate && cmd.category === 'navigation') {
        onNavigate(cmd.title);
      }
      onClose();
    },
    [onClose, onNavigate],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((i) => Math.min(i + 1, totalItems - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((i) => Math.max(i - 1, 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (selectedIndex < commands.length) {
            executeCommand(commands[selectedIndex]);
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    },
    [commands, selectedIndex, totalItems, executeCommand, onClose],
  );

  // Scroll selected item into view
  useEffect(() => {
    if (!listRef.current) return;
    const items = listRef.current.querySelectorAll('[role="option"]');
    if (items[selectedIndex]) {
      items[selectedIndex].scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const registry = getCommandRegistry();

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '12vh',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onKeyDown={handleKeyDown}
    >
      {/* Backdrop */}
      <div
        style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Palette */}
      <div
        style={{
          position: 'relative',
          width: '560px',
          maxWidth: 'calc(100vw - 40px)',
          maxHeight: '60vh',
          background: '#fff',
          borderRadius: '12px',
          boxShadow: '0 16px 48px rgba(0,0,0,0.25)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Search Input */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #e5e7eb' }}>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search commands or type anything…"
            aria-label="Command search input"
            style={{
              width: '100%',
              padding: '8px 12px',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              fontSize: '0.95rem',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {/* Results */}
        <div
          ref={listRef}
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '8px 0',
          }}
          role="listbox"
          aria-label="Command results"
        >
          {!hasResults && query.trim() && (
            <div style={{ padding: '24px 16px', textAlign: 'center', color: '#9ca3af', fontSize: '0.9rem' }}>
              No commands found for &ldquo;{query}&rdquo;
            </div>
          )}

          {!query.trim() && commands.length === 0 && (
            <div style={{ padding: '24px 16px', textAlign: 'center', color: '#9ca3af', fontSize: '0.9rem' }}>
              No commands registered
            </div>
          )}

          {/* Commands */}
          {commands.map((cmd, idx) => (
            <div
              key={cmd.id}
              role="option"
              aria-selected={idx === selectedIndex}
              onClick={() => executeCommand(cmd)}
              onMouseEnter={() => setSelectedIndex(idx)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 16px',
                cursor: 'pointer',
                background: idx === selectedIndex ? '#eff6ff' : 'transparent',
                transition: 'background 0.1s',
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: CATEGORY_COLORS[cmd.category],
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.9rem', fontWeight: 500, color: '#1f2937' }}>
                  {cmd.title}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 1 }}>
                  {cmd.description}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexShrink: 0 }}>
                <span
                  style={{
                    fontSize: '0.65rem',
                    padding: '1px 6px',
                    borderRadius: '4px',
                    background: CATEGORY_COLORS[cmd.category] + '18',
                    color: CATEGORY_COLORS[cmd.category],
                    fontWeight: 500,
                  }}
                >
                  {CATEGORY_LABELS[cmd.category]}
                </span>
                {cmd.hotkey && (
                  <kbd
                    style={{
                      fontSize: '0.65rem',
                      padding: '1px 5px',
                      borderRadius: '4px',
                      background: '#f3f4f6',
                      border: '1px solid #d1d5db',
                      color: '#4b5563',
                      fontFamily: 'inherit',
                    }}
                  >
                    {cmd.hotkey}
                  </kbd>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Footer hints */}
        <div
          style={{
            padding: '8px 16px',
            borderTop: '1px solid #e5e7eb',
            display: 'flex',
            gap: 16,
            fontSize: '0.7rem',
            color: '#9ca3af',
          }}
        >
          <span>↑↓ Navigate</span>
          <span>↵ Select</span>
          <span>Esc Close</span>
          {registry.count > 0 && (
            <span style={{ marginLeft: 'auto' }}>{registry.count} commands</span>
          )}
        </div>
      </div>
    </div>
  );
}
