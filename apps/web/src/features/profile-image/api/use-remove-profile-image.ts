'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteMyProfileImage, getMyProfileImageQueryKey } from '@/shared/api';
import { toast } from '@/shared/ui';

import { CHANGE_PROFILE_IMAGE_ERROR_MESSAGE } from '../model/profile-image-messages';

export interface UseRemoveProfileImageResult {
  /** 실패는 안에서 알린다. */
  remove: () => void;
  isRemoving: boolean;
}

/** 등록한 프로필 사진을 지워 기본 이미지로 되돌린다. */
export function useRemoveProfileImage(): UseRemoveProfileImageResult {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: () => deleteMyProfileImage(),
    onSuccess: async () => {
      const queryKey = getMyProfileImageQueryKey();

      // 다시 조회하면 404를 받을 뿐이다. 조회 훅이 쓰는 "사진 없음" 값으로 바로 바꾼다.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, null);
    },
    onError: () => {
      toast.add({ description: CHANGE_PROFILE_IMAGE_ERROR_MESSAGE });
    },
  });

  return { remove: () => mutate(), isRemoving: isPending };
}
