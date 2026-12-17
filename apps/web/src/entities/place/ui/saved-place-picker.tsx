'use client';

import type * as React from 'react';

import { Icon } from '@/shared/ui/icon';
import { Skeleton } from '@/shared/ui/skeleton';

import { useSavedPlacesQuery } from '../api/use-saved-places-query';
import type { DepartureDraft } from '../model/departure-draft';
import { toDepartureDraft } from '../model/to-departure-draft';
import { SavedPlaceList } from './saved-place-list';

export interface SavedPlacePickerProps {
  onSelect: (place: DepartureDraft) => void;
}

/**
 * 출발지 검색 화면에서 저장된 출발지를 고르는 영역 (Figma `90:7040`, 빈 상태 `90:7026`).
 *
 * 회원 API를 부르므로 게스트 화면에서는 렌더하지 않는다. 조회에 실패하면 아무것도 그리지
 * 않는다. 검색으로도 출발지를 고를 수 있어 오류를 알릴 필요가 없다.
 */
export function SavedPlacePicker({ onSelect }: SavedPlacePickerProps): React.JSX.Element | null {
  const { places, isLoading, isError } = useSavedPlacesQuery();

  if (isError) {
    return null;
  }

  return (
    <section aria-labelledby="saved-place-picker-title" className="flex w-full flex-col gap-3">
      <h2 id="saved-place-picker-title" className="px-1 text-bold-14 text-neutral-400">
        저장된 출발지
      </h2>
      {isLoading && (
        <div role="status" aria-label="저장된 출발지를 불러오는 중">
          <Skeleton className="h-[69px] w-full rounded-10" />
        </div>
      )}
      {!isLoading && places.length === 0 && <EmptySavedPlace />}
      {places.length > 0 && (
        <SavedPlaceList
          places={places}
          tone="muted"
          onSelect={(place) => onSelect(toDepartureDraft(place))}
        />
      )}
    </section>
  );
}

function EmptySavedPlace(): React.JSX.Element {
  return (
    <div className="flex flex-col items-center gap-3 rounded-12 bg-neutral-10 px-4 py-7.5">
      <Icon name="pinned-gray" size={30} />
      <p className="text-center text-medium-14 text-neutral-400">
        저장된 출발지가 없어요
        <br />
        출발지는 마이페이지에서 저장할 수 있어요
      </p>
    </div>
  );
}
