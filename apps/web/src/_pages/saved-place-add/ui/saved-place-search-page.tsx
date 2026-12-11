'use client';

import type * as React from 'react';

import { useRouter } from 'next/navigation';

import { PlaceSearchView } from '@/entities/place';
import { useAddSavedPlaceStore } from '@/features/saved-place/add-saved-place';

const LABEL_PATH = '/mypage/departure/label';

/** 마이페이지에서 저장할 출발지를 검색한다(HOME-01-AA-1). 고른 결과는 이름 화면으로 넘긴다. */
export function SavedPlaceSearchPage(): React.JSX.Element {
  const router = useRouter();
  const select = useAddSavedPlaceStore((state) => state.select);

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
