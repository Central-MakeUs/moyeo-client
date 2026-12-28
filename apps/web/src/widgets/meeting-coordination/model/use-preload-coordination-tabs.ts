'use client';

import { usePlaceViewQuery } from '@/entities/place';
import { useScheduleViewQuery } from '@/entities/schedule';

/**
 * 일정·위치 탭의 데이터를 화면을 열 때 함께 받아 둔다.
 *
 * 닫힌 탭은 그려지지 않아 처음 열 때에야 조회가 시작된다. 그동안 짧은 자리표시자가 들어가
 * 스크롤이 위로 튄다. 각 탭이 같은 조회를 쓰므로 요청이 겹치지는 않는다.
 *
 * @param inviteCode 탭이 없는 약속이면 빈 문자열을 넘긴다. 조회하지 않는다.
 */
export function usePreloadCoordinationTabs(inviteCode: string): void {
  useScheduleViewQuery(inviteCode, 'EARLIEST_DATE');
  usePlaceViewQuery(inviteCode);
}
