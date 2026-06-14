import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CommandRegistry, getCommandRegistry, resetCommandRegistry } from '../CommandRegistry';
import type { Command } from '../CommandRegistry';

function makeCmd(overrides: Partial<Command> & { id: string }): Command {
  return {
    title: overrides.id,
    description: '',
    category: 'actions',
    keywords: [],
    action: () => {},
    ...overrides,
  };
}

describe('CommandRegistry', () => {
  let registry: CommandRegistry;

  beforeEach(() => {
    registry = new CommandRegistry();
  });

  it('starts empty', () => {
    expect(registry.count).toBe(0);
  });

  it('registers a command', () => {
    registry.register(makeCmd({ id: 'test' }));
    expect(registry.count).toBe(1);
  });

  it('registers multiple commands', () => {
    registry.registerMany([
      makeCmd({ id: 'a' }),
      makeCmd({ id: 'b' }),
    ]);
    expect(registry.count).toBe(2);
  });

  it('unregisters a command', () => {
    registry.register(makeCmd({ id: 'test' }));
    registry.unregister('test');
    expect(registry.count).toBe(0);
  });

  it('gets a command by id', () => {
    const cmd = makeCmd({ id: 'test' });
    registry.register(cmd);
    expect(registry.get('test')).toEqual(cmd);
  });

  it('returns undefined for unknown id', () => {
    expect(registry.get('unknown')).toBeUndefined();
  });

  it('gets all commands', () => {
    registry.register(makeCmd({ id: 'a' }));
    registry.register(makeCmd({ id: 'b' }));
    expect(registry.getAll()).toHaveLength(2);
  });

  it('filters by category', () => {
    registry.register(makeCmd({ id: 'a', category: 'navigation' }));
    registry.register(makeCmd({ id: 'b', category: 'actions' }));
    registry.register(makeCmd({ id: 'c', category: 'navigation' }));
    const nav = registry.getByCategory('navigation');
    expect(nav).toHaveLength(2);
    expect(nav.map((c) => c.id)).toEqual(['a', 'c']);
  });

  it('searches by title', () => {
    registry.register(makeCmd({ id: 'a', title: 'Go to Sessions' }));
    registry.register(makeCmd({ id: 'b', title: 'Export Data' }));
    const results = registry.search('Sessions');
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe('a');
  });

  it('searches by description', () => {
    registry.register(makeCmd({ id: 'a', title: 'Cmd', description: 'Runs the analysis report' }));
    const results = registry.search('analysis');
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe('a');
  });

  it('searches by keyword', () => {
    registry.register(makeCmd({ id: 'a', title: 'Save', keywords: ['export', 'persist'] }));
    const results = registry.search('export');
    expect(results).toHaveLength(1);
  });

  it('searches by hotkey', () => {
    registry.register(makeCmd({ id: 'a', title: 'Open', hotkey: 'Ctrl+O' }));
    const results = registry.search('Ctrl+O');
    expect(results).toHaveLength(1);
  });

  it('returns all commands for empty search', () => {
    registry.register(makeCmd({ id: 'a' }));
    registry.register(makeCmd({ id: 'b' }));
    const results = registry.search('');
    expect(results).toHaveLength(2);
  });

  it('sorts by title match priority', () => {
    registry.register(makeCmd({ id: 'aaa', title: 'Session Review' }));
    registry.register(makeCmd({ id: 'bbb', title: 'Review All' }));
    const results = registry.search('Review');
    expect(results[0].id).toBe('bbb'); // title starts with "Review"
  });

  it('filters by enabled state', () => {
    registry.register(makeCmd({ id: 'a', title: 'Enabled', isEnabled: () => true }));
    registry.register(makeCmd({ id: 'b', title: 'Disabled', isEnabled: () => false }));
    expect(registry.getEnabled()).toHaveLength(1);
    expect(registry.getEnabled()[0].id).toBe('a');
  });

  it('gets command by hotkey', () => {
    registry.register(makeCmd({ id: 'a', title: 'Test', hotkey: 'Ctrl+T' }));
    const cmd = registry.getByHotkey('Ctrl+T');
    expect(cmd).toBeDefined();
    expect(cmd!.id).toBe('a');
  });

  it('returns undefined for unregistered hotkey', () => {
    expect(registry.getByHotkey('Ctrl+Z')).toBeUndefined();
  });

  it('clears all commands', () => {
    registry.register(makeCmd({ id: 'a' }));
    registry.register(makeCmd({ id: 'b' }));
    registry.clear();
    expect(registry.count).toBe(0);
  });

  it('warns on duplicate registration', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    registry.register(makeCmd({ id: 'dup' }));
    registry.register(makeCmd({ id: 'dup', title: 'Overwritten' }));
    expect(spy).toHaveBeenCalled();
    expect(registry.get('dup')!.title).toBe('Overwritten');
    spy.mockRestore();
  });

  it('getCommandRegistry returns singleton', () => {
    resetCommandRegistry();
    const a = getCommandRegistry();
    const b = getCommandRegistry();
    expect(a).toBe(b);
  });

  it('resetCommandRegistry creates fresh singleton', () => {
    resetCommandRegistry();
    const a = getCommandRegistry();
    a.register(makeCmd({ id: 'x' }));
    resetCommandRegistry();
    const b = getCommandRegistry();
    expect(b.count).toBe(0);
  });
});
