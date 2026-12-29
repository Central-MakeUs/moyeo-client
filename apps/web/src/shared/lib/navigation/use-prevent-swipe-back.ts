'use client';

import { useEffect } from 'react';

import { useStackScreen } from './stack-screen';

/**
 * `isPrevented`인 동안 이 화면의 iOS 스와이프 뒤로를 막는다.
 *
 * 스와이프는 `useBackHandler`를 거치지 않고 화면을 바로 닫는다. 나가기 전에 확인을 받아야 하는
 * 화면은 두 훅을 함께 쓴다. 스택 밖 화면에서는 아무 일도 하지 않는다.
 */
export function usePreventSwipeBack(isPrevented: boolean): void {
  const { setSwipeBackPrevented } = useStackScreen();

  useEffect(() => {
    if (!isPrevented) {
      return;
    }
    setSwipeBackPrevented?.(true);
    return () => setSwipeBackPrevented?.(false);
  }, [isPrevented, setSwipeBackPrevented]);
}
