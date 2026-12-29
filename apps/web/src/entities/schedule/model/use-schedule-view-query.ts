'use client';

import { getGetScheduleViewQueryKey, useGetScheduleView } from '@/shared/api';

import type { ScheduleSort, ScheduleView } from './schedule-view';

export interface UseScheduleViewQueryResult {
  data?: ScheduleView;
  isLoading: boolean;
  isError: boolean;
}

/**
 * inviteCode가 아직 없으면(쿼리 파싱 전) 빈 문자열을 받는다 — useMeetingDetailQuery와 같은 관례.
 *
 * 정렬을 바꾸면 새 목록이 올 때까지 이전 목록을 준다. 비워 두면 화면이 짧아져 스크롤이 위로 튄다.
 */
export function useScheduleViewQuery(
  inviteCode: string,
  sort: ScheduleSort
): UseScheduleViewQueryResult {
  const [scheduleViewPath] = getGetScheduleViewQueryKey(inviteCode);
  const { data, isLoading, isError } = useGetScheduleView(
    inviteCode,
    { sort },
    {
      query: {
        enabled: inviteCode.length > 0,
        // 다른 약속의 목록은 이어 보여주지 않는다.
        placeholderData: (previousView, previousQuery) =>
          previousQuery?.queryKey[0] === scheduleViewPath ? previousView : undefined,
      },
    }
  );

  return {
    data: data
      ? {
          participantCount: data.participantCount ?? 0,
          scheduleInputType: data.scheduleInputType,
          candidates: (data.candidates ?? []).map((candidate) => ({
            candidateDate: candidate.candidateDate ?? '',
            startTime: candidate.startTime ?? undefined,
            endTime: candidate.endTime ?? undefined,
            availableParticipantCount: candidate.availableParticipantCount ?? 0,
            availableParticipants: (candidate.availableParticipants ?? []).map((participant) => ({
              participantId: participant.participantId ?? 0,
              userId: participant.userId ?? null,
              nickname: participant.nickname ?? '',
            })),
          })),
        }
      : undefined,
    isLoading,
    // 보여 줄 값이 있으면 다시 읽다 실패해도 화면을 오류로 바꾸지 않는다.
    isError: isError && data === undefined,
  };
}
