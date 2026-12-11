'use client';

import * as React from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { getMyPlacesQueryKey, saveMyPlace, type SavePlaceRequest } from '@/shared/api';
import { toast } from '@/shared/ui';

/** ⚠️ 기획 확인 필요 문구 (spec-fixed §5). */
export const SAVE_SAVED_PLACE_ERROR_MESSAGE = '출발지 저장에 실패했어요.';
const ERROR_TOAST_ID = 'save-saved-place-failed';

export interface UseSaveSavedPlaceParams {
  /** 저장 성공 후. 어디로 갈지는 호출부가 정한다. */
  onSaved: () => void;
}

export interface UseSaveSavedPlaceReturn {
  /** 진행 중에 다시 부르면 무시한다(중복 POST 방지). */
  save: (request: SavePlaceRequest) => Promise<void>;
  isSaving: boolean;
}

/** 출발지를 저장하고, 마이페이지 목록이 새 항목을 보도록 목록 조회를 무효화한다. */
export function useSaveSavedPlace({ onSaved }: UseSaveSavedPlaceParams): UseSaveSavedPlaceReturn {
  const queryClient = useQueryClient();
  const [isSaving, setSaving] = React.useState(false);
  // state는 다음 렌더에야 바뀌어서, 같은 틱의 두 번째 호출을 막으려면 ref가 필요하다.
  const isSavingRef = React.useRef(false);

  const save = async (request: SavePlaceRequest) => {
    if (isSavingRef.current) {
      return;
    }
    isSavingRef.current = true;
    setSaving(true);

    try {
      await saveMyPlace(request);
      void queryClient.invalidateQueries({ queryKey: getMyPlacesQueryKey() });
      onSaved();
    } catch {
      toast.add({ id: ERROR_TOAST_ID, description: SAVE_SAVED_PLACE_ERROR_MESSAGE });
    } finally {
      isSavingRef.current = false;
      setSaving(false);
    }
  };

  return { save, isSaving };
}
