// ============================================================
// src/ui/components/sessions/SessionActionsMenu.tsx
//
// Session Actions Menu — per-session dropdown for navigating
// to Workflow, Review, or Analytics views.
//
// No workflow mutations. No delete. No archive action.
// ============================================================

import React, { useState, useRef, useEffect } from 'react';
import type { SessionSummaryDTO } from '../../../application';

type NavigateFn = (sessionId: string, view: 'workflow' | 'session-review' | 'analytics') => void;

interface SessionActionsMenuProps {
  session: SessionSummaryDTO;
  onNavigate: NavigateFn;
}

const menuContainerStyle: React.CSSProperties = {
  position: 'relative',
  display: 'inline-block',
};

const triggerBtnStyle: React.CSSProperties = {
  background: 'none',
  border: '1px solid #d1d5db',
  borderRadius: '4px',
  padding: '4px 8px',
  cursor: 'pointer',
  fontSize: '0.8rem',
  color: '#6b7280',
  lineHeight: 1,
};

const dropdownStyle: React.CSSProperties = {
  position: 'absolute',
  right: 0,
  top: '100%',
  marginTop: 4,
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '6px',
  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
  zIndex: 100,
  minWidth: 140,
  overflow: 'hidden',
};

const menuItemStyle = (isLast: boolean): React.CSSProperties => ({
  padding: '8px 14px',
  fontSize: '0.85rem',
  color: '#374151',
  cursor: 'pointer',
  borderBottom: isLast ? 'none' : '1px solid #f3f4f6',
  background: 'none',
  width: '100%',
  textAlign: 'left',
  border: 'none',
  display: 'block',
});

export function SessionActionsMenu({ session, onNavigate }: SessionActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isOpen]);

  // Focus first item on open, return to trigger on close
  useEffect(() => {
    if (isOpen && itemRefs.current[0]) {
      itemRefs.current[0].focus();
    } else if (!isOpen && triggerRef.current) {
      triggerRef.current.focus();
    }
  }, [isOpen]);

  const handleAction = (view: 'workflow' | 'session-review' | 'analytics') => {
    setIsOpen(false);
    onNavigate(session.sessionId, view);
  };

  const isActive = session.status === 'IN_PROGRESS';
  const isFinished = session.status === 'COMPLETED' || session.status === 'ABANDONED';

  const items: { label: string; view: 'workflow' | 'session-review' | 'analytics'; show: boolean }[] = [
    { label: 'Open Workflow', view: 'workflow', show: isActive },
    { label: 'Open Review', view: 'session-review', show: isFinished },
    { label: 'View Analytics', view: 'analytics', show: true },
  ];

  const visibleItems = items.filter((i) => i.show);

  // Reset item refs array
  itemRefs.current = itemRefs.current.slice(0, visibleItems.length);

  const handleMenuKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((prev) => {
          const next = (prev + 1) % visibleItems.length;
          itemRefs.current[next]?.focus();
          return next;
        });
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((prev) => {
          const next = (prev - 1 + visibleItems.length) % visibleItems.length;
          itemRefs.current[next]?.focus();
          return next;
        });
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        break;
    }
  };

  if (visibleItems.length === 0) return null;

  return (
    <div ref={menuRef} style={menuContainerStyle}>
      <button
        ref={triggerRef}
        onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); setActiveIndex(0); }}
        style={triggerBtnStyle}
        aria-label={`Actions for ${session.instrument}`}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        &bull;&bull;&bull;
      </button>

      {isOpen && (
        <div
          style={dropdownStyle}
          role="menu"
          onKeyDown={handleMenuKeyDown}
        >
          {visibleItems.map((item, idx) => (
            <button
              key={item.view}
              ref={(el) => { itemRefs.current[idx] = el; }}
              role="menuitem"
              tabIndex={-1}
              onClick={(e) => { e.stopPropagation(); handleAction(item.view); }}
              style={menuItemStyle(idx === visibleItems.length - 1)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
