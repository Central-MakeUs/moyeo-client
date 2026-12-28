'use client';

import type * as React from 'react';

import { DepartureSearchRoute } from '@/features/meeting/create-meeting';
import { useAppRouter } from '@/shared/lib/navigation';

const DEPARTURE_PATH = '/meetings/new/departure';

/** 약속을 만들며 출발지를 검색하는 화면(INV-03-A). */
export function CreateMeetingDepartureSearchPage(): React.JSX.Element {
  const router = useAppRouter();

  // 위저드가 아래에 있으면 거기까지 닫힌다. 새로고침해서 없으면 출발지 단계를 새로 연다.
  return <DepartureSearchRoute onClose={() => router.replace(DEPARTURE_PATH)} />;
}
