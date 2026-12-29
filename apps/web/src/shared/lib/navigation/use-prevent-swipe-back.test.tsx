import type * as React from 'react';

import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { StackScreenProvider } from './stack-screen';
import { usePreventSwipeBack } from './use-prevent-swipe-back';

describe('usePreventSwipeBack', () => {
  it('막아야 할 때 막고, 아니게 되면 푼다', () => {
    const setSwipeBackPrevented = vi.fn();
    const screen = { isInStack: true, isActive: true, hasEntered: true, setSwipeBackPrevented };
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <StackScreenProvider value={screen}>{children}</StackScreenProvider>
    );
    const { rerender } = renderHook(({ isDirty }) => usePreventSwipeBack(isDirty), {
      wrapper,
      initialProps: { isDirty: false },
    });
    expect(setSwipeBackPrevented).not.toHaveBeenCalled();

    rerender({ isDirty: true });
    expect(setSwipeBackPrevented).toHaveBeenLastCalledWith(true);

    rerender({ isDirty: false });
    expect(setSwipeBackPrevented).toHaveBeenLastCalledWith(false);
  });

  it('스택 밖 화면에서도 오류 없이 지나간다', () => {
    expect(() => renderHook(() => usePreventSwipeBack(true))).not.toThrow();
  });
});
