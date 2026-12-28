import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StackScreenProvider, useStackScreen } from './stack-screen';

describe('useStackScreen', () => {
  it('스택 밖(Next 라우트)에서는 보이고 들어온 상태를 돌려준다', () => {
    const { result } = renderHook(() => useStackScreen());

    expect(result.current).toEqual({ isInStack: false, isActive: true, hasEntered: true });
  });

  it('스택이 내려 준 상태를 그대로 돌려준다', () => {
    const screen = { isInStack: true, isActive: false, hasEntered: false };
    const { result } = renderHook(() => useStackScreen(), {
      wrapper: ({ children }) => (
        <StackScreenProvider value={screen}>{children}</StackScreenProvider>
      ),
    });

    expect(result.current).toBe(screen);
  });
});
