'use client';

import * as React from 'react';

import { useAppRouter } from '@/shared/lib/navigation';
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
import { ScreenLayout } from '@/shared/ui/layouts';
import { TopAppBar } from '@/shared/ui/top-app-bar';

const MYPAGE_PATH = '/mypage';

/** 저장할 출발지의 이름을 고르고 저장한다(HOME-01-AA-2). */
export function SavedPlaceLabelPage(): React.JSX.Element | null {
  const router = useAppRouter();
  const selected = useAddSavedPlaceStore((state) => state.selected);
  const reset = useAddSavedPlaceStore((state) => state.reset);
  // 저장 후 reset으로 selected가 비는 순간 아래 가드가 같은 곳으로 한 번 더 보내지 않게 막는다.
  const isLeavingRef = React.useRef(false);

  const { save, isSaving } = useSaveSavedPlace({
    onSaved: () => {
      isLeavingRef.current = true;
      // 스택 아래에 마이페이지가 있으면 검색·이름 두 화면을 닫고 돌아간다(replace → pop).
      // 주소로 바로 들어와 아래에 마이페이지가 없으면 이 화면을 마이페이지로 바꾼다.
      router.replace(MYPAGE_PATH);
    },
  });

  // 고른 결과는 이 화면이 스택에서 완전히 빠질 때 비운다. 저장 직후 비우면 밀려나는 동안
  // 화면이 아무것도 그리지 않아 흰 화면으로 빠진다.
  React.useEffect(() => {
    return () => {
      if (isLeavingRef.current) {
        reset();
      }
    };
  }, [reset]);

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
    <ScreenLayout
      topBar={
        <TopAppBar
          leading={
            <IconButton icon="chevron-left" aria-label="뒤로가기" onClick={() => router.back()} />
          }
        />
      }
    >
      <h1 className="px-5 pt-10 pb-12 text-extrabold-22 text-neutral-900">
        출발지 이름을 선택해주세요
      </h1>
      <SavedPlaceLabelForm
        address={selected.address ?? ''}
        isSaving={isSaving}
        onSubmit={handleSubmit}
      />
    </ScreenLayout>
  );
}
