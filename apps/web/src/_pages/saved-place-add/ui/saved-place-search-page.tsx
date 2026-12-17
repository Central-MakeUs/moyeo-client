'use client';

import * as React from 'react';

import { useRouter } from 'next/navigation';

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
  const router = useRouter();
  const select = useAddSavedPlaceStore((state) => state.select);

  // 마이페이지 버튼을 거치지 않고 주소로 들어온 경우다. 조회 중이거나 실패하면 막지 않는다.
  const { places } = useSavedPlacesQuery();
  const isLimitReached = hasReachedSavedPlaceLimit(places.length);

  React.useEffect(() => {
    if (isLimitReached) {
      toast.add({ id: LIMIT_TOAST_ID, description: SAVED_PLACE_LIMIT_MESSAGE });
      router.replace(MYPAGE_PATH);
    }
  }, [isLimitReached, router]);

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
