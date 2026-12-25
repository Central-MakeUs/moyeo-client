'use client';

import * as React from 'react';

import { useQueryClient } from '@tanstack/react-query';

import {
  getMyPlacesQueryKey,
  updateMyPlace,
  type RenameSavedPlaceRequest,
  type SavedPlaceListResponse,
} from '@/shared/api';
import { toast } from '@/shared/ui';

/** ⚠️ 기획 확인 필요 문구 (issue-314.md). */
const UPDATE_SAVED_PLACE_ERROR_MESSAGE = '출발지 수정에 실패했어요.';
const ERROR_TOAST_ID = 'update-saved-place-failed';

export interface UseUpdateSavedPlaceParams {
  /** 수정 성공 후. 어디로 갈지는 호출부가 정한다. */
  onSaved: () => void;
}

export interface UseUpdateSavedPlaceReturn {
  /** 진행 중에 다시 부르면 무시한다(중복 PATCH 방지). */
  update: (placeId: number, request: RenameSavedPlaceRequest) => Promise<void>;
  isSaving: boolean;
}

/** 저장된 출발지의 이름과 분류를 바꾸고 목록에 바로 반영한다. */
export function useUpdateSavedPlace({
  onSaved,
}: UseUpdateSavedPlaceParams): UseUpdateSavedPlaceReturn {
  const queryClient = useQueryClient();
  const [isSaving, setSaving] = React.useState(false);
  // state는 다음 렌더에야 바뀌어서, 같은 틱의 두 번째 호출을 막으려면 ref가 필요하다.
  const isSavingRef = React.useRef(false);

  const update = async (placeId: number, request: RenameSavedPlaceRequest) => {
    if (isSavingRef.current) {
      return;
    }
    isSavingRef.current = true;
    setSaving(true);

    try {
      const updated = await updateMyPlace(placeId, request);
      // 재조회만 기다리면 돌아간 목록에 옛 이름이 잠깐 보인다. 캐시를 먼저 바꾸고 서버 값으로 맞춘다.
      queryClient.setQueryData<SavedPlaceListResponse>(getMyPlacesQueryKey(), (list) =>
        list
          ? {
              ...list,
              places: list.places?.map((place) => (place.id === placeId ? updated : place)),
            }
          : list
      );
      void queryClient.invalidateQueries({ queryKey: getMyPlacesQueryKey() });
      onSaved();
    } catch {
      toast.add({ id: ERROR_TOAST_ID, description: UPDATE_SAVED_PLACE_ERROR_MESSAGE });
    } finally {
      isSavingRef.current = false;
      setSaving(false);
    }
  };

  return { update, isSaving };
}
