'use client';

import * as React from 'react';

import { useQueryClient } from '@tanstack/react-query';

/**
 * 다른 화면에 갔다가 돌아오면 오래된 조회만 다시 읽는다.
 *
 * TanStack Query는 화면이 마운트될 때 오래된 조회를 다시 읽는다. 스택 아래 화면은 언마운트되지
 * 않아 그 기회가 없고, 그대로 두면 홈의 참여 인원 같은 값이 계속 옛날 값으로 남는다.
 */
export function useRefetchOnReturn(isActive: boolean): void {
  const queryClient = useQueryClient();
  const wasActiveRef = React.useRef(isActive);

  React.useEffect(() => {
    const isReturning = isActive && !wasActiveRef.current;
    wasActiveRef.current = isActive;

    if (isReturning) {
      // 저장 직후라면 무효화로 이미 읽는 중이다. 그 요청을 취소하고 또 보내지 않는다.
      void queryClient.refetchQueries({ type: 'active', stale: true }, { cancelRefetch: false });
    }
  }, [isActive, queryClient]);
}
