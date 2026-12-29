'use client';

import { onlineManager, type InvalidateQueryFilters, useQueryClient } from '@tanstack/react-query';

import { getGetMeetingViewQueryKey, getGetMyMeetingsQueryKey } from '@/shared/api';

/** 조회를 다시 읽는다. 하나라도 실패하면 거부하는 함수를 준다. */
function useRefreshQueries(filters: InvalidateQueryFilters): () => Promise<void> {
  const queryClient = useQueryClient();

  return async () => {
    // 오프라인이면 조회가 실패하지 않고 멈춰 있어, 연결될 때까지 끝나지 않는다.
    if (!onlineManager.isOnline()) {
      throw new Error('오프라인에서는 새로고침할 수 없다');
    }
    await queryClient.invalidateQueries(filters, { throwOnError: true });
  };
}

/** 내 약속 목록을 다시 읽는다. */
export function useRefreshMeetings(): () => Promise<void> {
  return useRefreshQueries({ queryKey: getGetMyMeetingsQueryKey() });
}

/** 약속 현황과 그 아래 일정·위치 조율 현황을 다시 읽는다. */
export function useRefreshMeetingView(inviteCode: string): () => Promise<void> {
  const [meetingViewPath] = getGetMeetingViewQueryKey(inviteCode);

  return useRefreshQueries({
    predicate: ({ queryKey: [path] }) =>
      path === meetingViewPath || String(path).startsWith(`${meetingViewPath}/`),
  });
}
