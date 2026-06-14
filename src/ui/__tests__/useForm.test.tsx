import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useForm } from '../hooks/useForm';

describe('useForm hook', () => {
  it('returns initial values', () => {
    const { result } = renderHook(() => useForm({ name: 'test', count: 42 }));
    expect(result.current.values).toEqual({ name: 'test', count: 42 });
  });

  it('returns empty object when no initial values provided', () => {
    const { result } = renderHook(() => useForm());
    expect(result.current.values).toEqual({});
  });

  it('updates a single value with setValue', () => {
    const { result } = renderHook(() => useForm({ name: 'test' }));
    act(() => {
      result.current.setValue('name', 'updated');
    });
    expect(result.current.values.name).toBe('updated');
  });

  it('adds new keys with setValue', () => {
    const { result } = renderHook(() => useForm({}));
    act(() => {
      result.current.setValue('newKey', 'newValue');
    });
    expect(result.current.values.newKey).toBe('newValue');
  });

  it('merges multiple values with setValues', () => {
    const { result } = renderHook(() => useForm({ a: 1, b: 2 }));
    act(() => {
      result.current.setValues({ b: 3, c: 4 });
    });
    expect(result.current.values).toEqual({ a: 1, b: 3, c: 4 });
  });

  it('resets to initial values with resetForm', () => {
    const { result } = renderHook(() => useForm({ name: 'original' }));
    act(() => {
      result.current.setValue('name', 'changed');
    });
    expect(result.current.values.name).toBe('changed');
    act(() => {
      result.current.resetForm();
    });
    expect(result.current.values.name).toBe('original');
  });

  it('getData returns a copy of values', () => {
    const { result } = renderHook(() => useForm({ key: 'value' }));
    const data = result.current.getData();
    expect(data).toEqual({ key: 'value' });
    // Verify it's a copy
    data.key = 'mutated';
    expect(result.current.values.key).toBe('value');
  });

  it('handles complex nested values', () => {
    const initial = { items: [{ id: 1, name: 'item1' }], active: true };
    const { result } = renderHook(() => useForm(initial));
    act(() => {
      result.current.setValue('items', [...result.current.values.items as Array<unknown>, { id: 2, name: 'item2' }]);
    });
    expect((result.current.values.items as Array<unknown>).length).toBe(2);
  });
});
