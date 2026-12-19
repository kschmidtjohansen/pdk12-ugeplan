import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FLASH_MS, noteChange, releaseChanges, resetChangeFlash, useFlashingIds } from './changeFlash';

afterEach(() => { resetChangeFlash(); vi.useRealTimers(); });

describe('changeFlash', () => {
  it('lyser først op, når brugeren henter de nye data, og slukker igen', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useFlashingIds());
    act(() => { noteChange('a1'); noteChange('a2'); noteChange(undefined); });
    expect(result.current.size).toBe(0);
    act(() => releaseChanges());
    expect([...result.current].sort()).toEqual(['a1', 'a2']);
    act(() => { vi.advanceTimersByTime(FLASH_MS); });
    expect(result.current.size).toBe(0);
  });
  it('gør ingenting, når der ikke er ændringer', () => {
    const { result } = renderHook(() => useFlashingIds());
    act(() => releaseChanges());
    expect(result.current.size).toBe(0);
  });
});
