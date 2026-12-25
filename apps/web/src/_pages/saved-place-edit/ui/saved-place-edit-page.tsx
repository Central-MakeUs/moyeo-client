'use client';

import * as React from 'react';

import { useRouter, useSearchParams } from 'next/navigation';

import { useSavedPlacesQuery } from '@/entities/place';
import { SavedPlaceLabelForm, type SavedPlaceLabel } from '@/features/saved-place/add-saved-place';
import { useUpdateSavedPlace } from '@/features/saved-place/edit';
import { IconButton } from '@/shared/ui/icon-button';
import { TopAppBar } from '@/shared/ui/top-app-bar';

const MYPAGE_PATH = '/mypage';
const PLACE_ID_PARAM = 'placeId';

/** 저장된 출발지의 이름과 분류를 바꾼다 (Figma `95:4356`). */
export function SavedPlaceEditPage(): React.JSX.Element {
  // useSearchParams를 쓰므로 Suspense 경계가 필요하다.
  return (
    <React.Suspense fallback={null}>
      <SavedPlaceEditContent />
    </React.Suspense>
  );
}

function SavedPlaceEditContent(): React.JSX.Element {
  const router = useRouter();
  const placeId = Number(useSearchParams().get(PLACE_ID_PARAM));
  const { places, isLoading } = useSavedPlacesQuery();
  const place = places.find(({ id }) => id === placeId);

  // 마이페이지에서 눌러 들어오므로 되감는다. 주소로 곧장 들어와 되감을 곳이 없으면 새로 연다.
  const close = () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.replace(MYPAGE_PATH);
  };

  const { update, isSaving } = useUpdateSavedPlace({ onSaved: close });

  // 이미 지웠거나 목록을 불러오지 못하면 수정할 대상이 없다. 다시 시도는 마이페이지에 있다.
  const isMissing = !isLoading && !place;
  React.useEffect(() => {
    if (isMissing) {
      router.replace(MYPAGE_PATH);
    }
  }, [isMissing, router]);

  const handleSubmit = (label: SavedPlaceLabel) => {
    void update(placeId, label);
  };

  return (
    <div className="flex h-dvh flex-col">
      <TopAppBar
        className="shrink-0"
        leading={<IconButton icon="chevron-left" aria-label="뒤로가기" onClick={close} />}
      />
      <h1 className="px-5 pt-10 pb-12 text-extrabold-22 text-neutral-900">
        출발지 이름을 선택해주세요
      </h1>
      {place && (
        <SavedPlaceLabelForm
          address={place.address}
          initialLabel={place}
          isSaving={isSaving}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}
