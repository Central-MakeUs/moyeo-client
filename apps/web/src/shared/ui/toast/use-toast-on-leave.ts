'use client';

import * as React from 'react';

import { useStackScreen } from '@/shared/lib/navigation';

import { toast } from './toast';

/**
 * 저장하고 화면을 닫을 때, 토스트를 돌아간 화면에서 띄운다.
 *
 * 바로 띄우면 닫히는 화면의 하단 버튼 위에 떴다가 돌아간 화면 기준으로 내려앉는다. 이 화면이
 * 맨 위에서 물러날 때까지 기다린다. 부른 뒤에는 반드시 화면을 닫아야 한다.
 * 스택 밖 화면은 물러나는 시점을 알 수 없어 바로 띄운다.
 */
export function useToastOnLeave(): (message: string) => void {
  const { isInStack, isActive } = useStackScreen();
  const pendingMessageRef = React.useRef<string | null>(null);

  const showPending = React.useCallback(() => {
    if (pendingMessageRef.current === null) {
      return;
    }
    toast.add({ description: pendingMessageRef.current });
    pendingMessageRef.current = null;
  }, []);

  React.useEffect(() => {
    if (!isActive) {
      showPending();
    }
  }, [isActive, showPending]);

  // 다른 화면으로 바뀌며 바로 사라지는 경우에도 안내를 잃지 않는다.
  React.useEffect(() => showPending, [showPending]);

  return React.useCallback(
    (message: string) => {
      pendingMessageRef.current = message;
      if (!isInStack) {
        showPending();
      }
    },
    [isInStack, showPending]
  );
}
