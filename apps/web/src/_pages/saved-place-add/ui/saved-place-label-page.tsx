'use client';

import * as React from 'react';

import { useRouter } from 'next/navigation';

import {
  SAVE_SAVED_PLACE_ERROR_MESSAGE,
  SavedPlaceLabelForm,
  toSavePlaceRequest,
  useAddSavedPlaceStore,
  useSaveSavedPlace,
  type SavedPlaceLabel,
} from '@/features/saved-place/add-saved-place';
import { toast } from '@/shared/ui';
import { IconButton } from '@/shared/ui/icon-button';
import { TopAppBar } from '@/shared/ui/top-app-bar';

const MYPAGE_PATH = '/mypage';
/** 마이페이지 → 검색 → 이름. 이보다 짧으면 검색 주소로 바로 들어와 되감을 마이페이지가 없다. */
const FULL_FLOW_HISTORY_LENGTH = 3;

/**
 * 저장을 마치고 마이페이지로 돌아간다. 새로 열면 검색 화면이 기록에 남아, 뒤로가기가
 * 이미 끝난 검색으로 들어간다. 그래서 검색과 이름 두 단계를 되감는다.
 */
function closeAddFlow(replaceWithMypage: () => void): void {
  if (window.history.length >= FULL_FLOW_HISTORY_LENGTH) {
    window.history.go(-2);
    return;
  }
  replaceWithMypage();
}

/** 저장할 출발지의 이름을 고르고 저장한다(HOME-01-AA-2). */
export function SavedPlaceLabelPage(): React.JSX.Element | null {
  const router = useRouter();
  const selected = useAddSavedPlaceStore((state) => state.selected);
  const reset = useAddSavedPlaceStore((state) => state.reset);
  // 저장 후 reset으로 selected가 비는 순간 아래 가드가 같은 곳으로 한 번 더 보내지 않게 막는다.
  const isLeavingRef = React.useRef(false);

  const { save, isSaving } = useSaveSavedPlace({
    onSaved: () => {
      isLeavingRef.current = true;
      closeAddFlow(() => router.replace(MYPAGE_PATH));
      reset();
    },
  });

  // 검색을 거치지 않고 들어왔거나 새로고침해 고른 결과가 없으면 저장할 대상이 없다.
  React.useEffect(() => {
    if (!selected && !isLeavingRef.current) {
      router.replace(MYPAGE_PATH);
    }
  }, [selected, router]);

  if (!selected) {
    return null;
  }

  const handleSubmit = (label: SavedPlaceLabel) => {
    try {
      void save(toSavePlaceRequest(selected, label));
    } catch {
      toast.add({ description: SAVE_SAVED_PLACE_ERROR_MESSAGE });
    }
  };

  return (
    <div className="flex h-dvh flex-col">
      <TopAppBar
        className="shrink-0"
        leading={
          <IconButton icon="chevron-left" aria-label="뒤로가기" onClick={() => router.back()} />
        }
      />
      <h1 className="px-5 pt-10 pb-12 text-extrabold-22 text-neutral-900">
        출발지 이름을 선택해주세요
      </h1>
      <SavedPlaceLabelForm
        address={selected.address ?? ''}
        isSaving={isSaving}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
