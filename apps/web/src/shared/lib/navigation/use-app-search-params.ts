'use client';

import { useMemo } from 'react';

import { useSearchParams } from 'next/navigation';

import { useStackScreen } from './stack-screen';

/**
 * 이 화면의 쿼리를 읽는다. 스택 화면이 될 수 있는 곳에서는 Next `useSearchParams` 대신 쓴다.
 *
 * Next 훅은 지금 주소를 따라간다. 스택에서는 뒤로 가는 순간 주소가 먼저 바뀌어, 아직 밀려나는
 * 중인 화면이 자기 값을 잃는다. 스택 화면이면 열 때 받은 값을 준다.
 */
export function useAppSearchParams(): URLSearchParams {
  const { isInStack, params } = useStackScreen();
  const searchParams = useSearchParams();

  return useMemo(
    () => new URLSearchParams(isInStack ? params : searchParams.toString()),
    [isInStack, params, searchParams]
  );
}
