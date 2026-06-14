import React, { createContext, useContext, useEffect, useMemo, useCallback, useRef, useState } from 'react';

export interface Shortcut {
  id: string;
  keys: string;
  description: string;
  category: string;
  priority?: number;
  enabled?: boolean;
  handler: () => void;
}

interface ShortcutContextValue {
  registerShortcut: (shortcut: Shortcut) => () => void;
  unregisterShortcut: (id: string) => void;
  getShortcuts: () => Shortcut[];
  isAnyModalOpen: boolean;
  setModalOpen: (id: string, open: boolean) => void;
}

const ShortcutContext = createContext<ShortcutContextValue | null>(null);

function parseKeys(keys: string): { key: string; ctrl: boolean; shift: boolean; alt: boolean } {
  const parts = keys.toLowerCase().split('+');
  return {
    key: parts[parts.length - 1],
    ctrl: parts.includes('ctrl'),
    shift: parts.includes('shift'),
    alt: parts.includes('alt'),
  };
}

function matchEvent(e: KeyboardEvent, shortcut: Shortcut): boolean {
  if (!(shortcut.enabled ?? true)) return false;
  const parsed = parseKeys(shortcut.keys);
  const targetKey = parsed.key;
  const pressedKey = e.key.toLowerCase();

  const keyMatch =
    pressedKey === targetKey ||
    (targetKey === 'escape' && e.key === 'Escape') ||
    (targetKey === 'enter' && e.key === 'Enter') ||
    (targetKey === ' ' && e.key === ' ') ||
    (targetKey === 'tab' && e.key === 'Tab') ||
    (targetKey === 'delete' && (e.key === 'Delete' || e.key === 'Backspace'));

  return (
    keyMatch &&
    e.ctrlKey === parsed.ctrl &&
    e.shiftKey === parsed.shift &&
    e.altKey === parsed.alt
  );
}

export function KeyboardShortcutProvider({ children }: { children: React.ReactNode }) {
  const shortcutsRef = useRef<Map<string, Shortcut>>(new Map());
  const modalStackRef = useRef<Set<string>>(new Set());
  const [modals, setModals] = useState<Set<string>>(new Set());

  const registerShortcut = useCallback((shortcut: Shortcut): (() => void) => {
    shortcutsRef.current.set(shortcut.id, shortcut);
    return () => {
      shortcutsRef.current.delete(shortcut.id);
    };
  }, []);

  const unregisterShortcut = useCallback((id: string) => {
    shortcutsRef.current.delete(id);
  }, []);

  const getShortcuts = useCallback((): Shortcut[] => {
    return Array.from(shortcutsRef.current.values());
  }, []);

  const isAnyModalOpen = modals.size > 0;

  const setModalOpen = useCallback((id: string, open: boolean) => {
    setModals((prev) => {
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
    if (open) {
      modalStackRef.current.add(id);
    } else {
      modalStackRef.current.delete(id);
    }
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const shortcuts = Array.from(shortcutsRef.current.values())
        .filter((s) => s.enabled ?? true)
        .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

      const isModal = modalStackRef.current.size > 0;

      for (const shortcut of shortcuts) {
        if (matchEvent(e, shortcut)) {
          // If a modal is open, only allow Escape and the modal's own shortcuts
          if (isModal && shortcut.keys.toLowerCase() !== 'escape' && shortcut.keys.toLowerCase() !== 'ctrl+k') {
            // Check if this shortcut belongs to the topmost modal
            const topModalId = Array.from(modalStackRef.current).pop();
            if (topModalId && shortcut.id !== topModalId) continue;
          }

          e.preventDefault();
          e.stopPropagation();
          shortcut.handler();
          return;
        }
      }
    };

    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const value = useMemo<ShortcutContextValue>(
    () => ({ registerShortcut, unregisterShortcut, getShortcuts, isAnyModalOpen, setModalOpen }),
    [registerShortcut, unregisterShortcut, getShortcuts, isAnyModalOpen, setModalOpen],
  );

  return <ShortcutContext.Provider value={value}>{children}</ShortcutContext.Provider>;
}

export function useShortcuts(): ShortcutContextValue {
  const ctx = useContext(ShortcutContext);
  if (!ctx) throw new Error('useShortcuts must be used within a KeyboardShortcutProvider');
  return ctx;
}
