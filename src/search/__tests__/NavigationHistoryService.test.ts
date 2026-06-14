import { describe, it, expect, beforeEach } from 'vitest';
import { NavigationHistoryService } from '../NavigationHistoryService';

describe('NavigationHistoryService', () => {
  let nav: NavigationHistoryService;

  beforeEach(() => {
    nav = new NavigationHistoryService(10);
  });

  it('starts empty', () => {
    expect(nav.size).toBe(0);
    expect(nav.current()).toBeNull();
  });

  it('cannot go back when empty', () => {
    expect(nav.canGoBack()).toBe(false);
    expect(nav.goBack()).toBeNull();
  });

  it('cannot go forward when empty', () => {
    expect(nav.canGoForward()).toBe(false);
    expect(nav.goForward()).toBeNull();
  });

  it('pushes an entry and sets as current', () => {
    nav.push({ view: 'workflow', label: 'Workflow', timestamp: '' });
    expect(nav.size).toBe(1);
    expect(nav.current()!.view).toBe('workflow');
  });

  it('can go back after two pushes', () => {
    nav.push({ view: 'a', label: 'A', timestamp: '' });
    nav.push({ view: 'b', label: 'B', timestamp: '' });
    expect(nav.canGoBack()).toBe(true);
    const back = nav.goBack();
    expect(back!.view).toBe('a');
  });

  it('can go forward after going back', () => {
    nav.push({ view: 'a', label: 'A', timestamp: '' });
    nav.push({ view: 'b', label: 'B', timestamp: '' });
    nav.goBack();
    expect(nav.canGoForward()).toBe(true);
    const fwd = nav.goForward();
    expect(fwd!.view).toBe('b');
  });

  it('truncates forward history on new push', () => {
    nav.push({ view: 'a', label: 'A', timestamp: '' });
    nav.push({ view: 'b', label: 'B', timestamp: '' });
    nav.goBack();
    nav.push({ view: 'c', label: 'C', timestamp: '' });
    expect(nav.canGoForward()).toBe(false);
    expect(nav.current()!.view).toBe('c');
  });

  it('returns null for current when empty', () => {
    expect(nav.current()).toBeNull();
  });

  it('adds timestamp automatically', () => {
    nav.push({ view: 'test', label: 'Test', timestamp: '' });
    const entry = nav.current()!;
    expect(entry.timestamp).toBeTruthy();
    expect(() => new Date(entry.timestamp)).not.toThrow();
  });

  it('getRecent returns most recent entries reversed', () => {
    nav.push({ view: 'a', label: 'A', timestamp: '' });
    nav.push({ view: 'b', label: 'B', timestamp: '' });
    nav.push({ view: 'c', label: 'C', timestamp: '' });
    const recent = nav.getRecent(2);
    expect(recent).toHaveLength(2);
    expect(recent[0].view).toBe('c');
    expect(recent[1].view).toBe('b');
  });

  it('getAll returns all entries', () => {
    nav.push({ view: 'a', label: 'A', timestamp: '' });
    nav.push({ view: 'b', label: 'B', timestamp: '' });
    expect(nav.getAll()).toHaveLength(2);
  });

  it('clears all entries', () => {
    nav.push({ view: 'a', label: 'A', timestamp: '' });
    nav.clear();
    expect(nav.size).toBe(0);
    expect(nav.current()).toBeNull();
    expect(nav.canGoBack()).toBe(false);
  });

  it('respects max size', () => {
    const small = new NavigationHistoryService(3);
    for (let i = 0; i < 5; i++) {
      small.push({ view: String(i), label: String(i), timestamp: '' });
    }
    expect(small.size).toBe(3);
    expect(small.getAll().map((e) => e.view)).toEqual(['2', '3', '4']);
  });
});
