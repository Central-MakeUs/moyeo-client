import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StackScreenProvider } from '@/shared/lib/navigation';

import { ToastOffsetBoundary } from './toast';

const readOffset = () => document.documentElement.style.getPropertyValue('--toast-bottom-offset');

function renderScreens(active: '현황' | '수정') {
  const screenState = (name: string) => ({
    isInStack: true,
    isActive: active === name,
    hasEntered: true,
  });

  return (
    <>
      <StackScreenProvider value={screenState('현황')}>
        <ToastOffsetBoundary bottomOffset="2rem" />
      </StackScreenProvider>
      <StackScreenProvider value={screenState('수정')}>
        <ToastOffsetBoundary bottomOffset="8rem" />
      </StackScreenProvider>
    </>
  );
}

describe('ToastOffsetBoundary', () => {
  it('스택에서는 맨 위 화면의 높이를 쓰고, 그 화면이 닫히기 시작하면 아래 화면 높이로 바꾼다', () => {
    const { rerender } = render(renderScreens('수정'));
    expect(readOffset()).toBe('8rem');

    // 닫히는 화면은 전환이 끝날 때까지 마운트돼 있다.
    rerender(renderScreens('현황'));
    expect(readOffset()).toBe('2rem');
  });

  it('스택 밖 화면에서는 떠 있는 동안 높이를 전하고 사라지면 지운다', () => {
    const { unmount } = render(<ToastOffsetBoundary bottomOffset="8rem" />);
    expect(readOffset()).toBe('8rem');

    unmount();
    expect(readOffset()).toBe('');
  });
});
