'use client';

import * as React from 'react';

import { useAppRouter, useStackScreen } from '@/shared/lib/navigation';
import {
  hasReachedSavedPlaceLimit,
  PlaceSearchView,
  SAVED_PLACE_LIMIT_MESSAGE,
  useSavedPlacesQuery,
} from '@/entities/place';
import { useAddSavedPlaceStore } from '@/features/saved-place/add-saved-place';
import { toast } from '@/shared/ui';

const MYPAGE_PATH = '/mypage';
const LIMIT_TOAST_ID = 'saved-place-limit';
const LABEL_PATH = '/mypage/departure/label';

/** 마이페이지에서 저장할 출발지를 검색한다(HOME-01-AA-1). 고른 결과는 이름 화면으로 넘긴다. */
export function SavedPlaceSearchPage(): React.JSX.Element | null {
  const router = useAppRouter();
  const select = useAddSavedPlaceStore((state) => state.select);

  // 마이페이지 버튼을 거치지 않고 주소로 들어온 경우다. 조회 중이거나 실패하면 막지 않는다.
  const { places } = useSavedPlacesQuery();
  const isLimitReached = hasReachedSavedPlaceLimit(places.length);
  // 이름 화면에서 저장하면 목록이 늘어 이 화면(스택 아래에 살아 있음)도 한도에 닿는다.
  // 그때 다시 마이페이지로 보내면 이미 돌아가는 이동과 겹치므로, 보이는 동안에만 막는다.
  const { isActive } = useStackScreen();
  const shouldLeave = isLimitReached && isActive;

  React.useEffect(() => {
    if (shouldLeave) {
      toast.add({ id: LIMIT_TOAST_ID, description: SAVED_PLACE_LIMIT_MESSAGE });
      router.replace(MYPAGE_PATH);
    }
  }, [shouldLeave, router]);

  if (isLimitReached) {
    return null;
  }

  return (
    <PlaceSearchView
      onBack={() => router.back()}
      onSelect={(_place, result) => {
        select(result);
        router.push(LABEL_PATH);
      }}
    />
  );
}
