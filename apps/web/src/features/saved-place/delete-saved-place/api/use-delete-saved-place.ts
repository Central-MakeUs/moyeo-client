'use client';

import * as React from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { deleteMyPlace, getMyPlacesQueryKey, type SavedPlaceListResponse } from '@/shared/api';
import { toast } from '@/shared/ui';

/** ⚠️ 기획 확인 필요 문구 (issue-313.md). */
const DELETE_SAVED_PLACE_ERROR_MESSAGE = '출발지 삭제에 실패했어요.';
const ERROR_TOAST_ID = 'delete-saved-place-failed';

export interface UseDeleteSavedPlaceParams {
  /** 성공하든 실패하든 요청이 끝난 뒤. 확인창을 닫는 데 쓴다. */
  onSettled: () => void;
}

export interface UseDeleteSavedPlaceReturn {
  /** 진행 중에 다시 부르면 무시한다(중복 DELETE 방지). */
  deletePlace: (placeId: number) => Promise<void>;
  isDeleting: boolean;
}

/** 저장된 출발지를 삭제하고 목록에서 바로 없앤다. */
export function useDeleteSavedPlace({
  onSettled,
}: UseDeleteSavedPlaceParams): UseDeleteSavedPlaceReturn {
  const queryClient = useQueryClient();
  const [isDeleting, setDeleting] = React.useState(false);
  // state는 다음 렌더에야 바뀌어서, 같은 틱의 두 번째 호출을 막으려면 ref가 필요하다.
  const isDeletingRef = React.useRef(false);

  const deletePlace = async (placeId: number) => {
    if (isDeletingRef.current) {
      return;
    }
    isDeletingRef.current = true;
    setDeleting(true);

    try {
      await deleteMyPlace(placeId);
      // 재조회만 기다리면 지운 카드가 잠깐 남아 보인다. 캐시에서 먼저 빼고 서버 값으로 맞춘다.
      queryClient.setQueryData<SavedPlaceListResponse>(getMyPlacesQueryKey(), (list) =>
        list ? { ...list, places: list.places?.filter((place) => place.id !== placeId) } : list
      );
      void queryClient.invalidateQueries({ queryKey: getMyPlacesQueryKey() });
    } catch {
      toast.add({ id: ERROR_TOAST_ID, description: DELETE_SAVED_PLACE_ERROR_MESSAGE });
    } finally {
      isDeletingRef.current = false;
      setDeleting(false);
      onSettled();
    }
  };

  return { deletePlace, isDeleting };
}
