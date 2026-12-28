import type * as React from 'react';

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { StackScreenProvider } from '@/shared/lib/navigation';

import { toast } from './toast';
import { useToastOnLeave } from './use-toast-on-leave';

const addToast = vi.spyOn(toast, 'add');

beforeEach(() => {
  addToast.mockClear();
});

describe('useToastOnLeave', () => {
  it('스택 화면이면 화면이 물러날 때 한 번만 띄운다', () => {
    const screen = { isInStack: true, isActive: true, hasEntered: true };
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <StackScreenProvider value={{ ...screen }}>{children}</StackScreenProvider>
    );
    const { result, rerender, unmount } = renderHook(() => useToastOnLeave(), { wrapper });

    result.current('응답을 수정했어요');
    expect(addToast).not.toHaveBeenCalled();

    screen.isActive = false;
    rerender();
    expect(addToast).toHaveBeenCalledWith({ description: '응답을 수정했어요' });

    unmount();
    expect(addToast).toHaveBeenCalledTimes(1);
  });

  it('스택 밖 화면이면 바로 띄운다', () => {
    const { result } = renderHook(() => useToastOnLeave());

    result.current('응답을 수정했어요');

    expect(addToast).toHaveBeenCalledWith({ description: '응답을 수정했어요' });
  });
});
