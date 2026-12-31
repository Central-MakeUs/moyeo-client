'use client';

import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getMyProfileImageQueryKey, saveMyProfileImage } from '@/shared/api';
import { toast } from '@/shared/ui';

import { CHANGE_PROFILE_IMAGE_ERROR_MESSAGE } from '../model/profile-image-messages';

const UPLOAD_FILE_NAME = 'profile.jpg';

export interface UseUploadProfileImageResult {
  /** 실패는 안에서 알린다. 진행 중에 다시 부르면 무시한다. */
  upload: (image: Blob) => Promise<void>;
  isUploading: boolean;
}

export function useUploadProfileImage(): UseUploadProfileImageResult {
  const queryClient = useQueryClient();
  const isUploadingRef = React.useRef(false);

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (image: Blob) =>
      saveMyProfileImage({ image: new File([image], UPLOAD_FILE_NAME, { type: image.type }) }),
    onSuccess: async (_response, image) => {
      const queryKey = getMyProfileImageQueryKey();

      // 방금 올린 사진을 또 내려받을 필요가 없다. 올린 사진을 그대로 쓴다.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, image);
    },
    onError: () => {
      toast.add({ description: CHANGE_PROFILE_IMAGE_ERROR_MESSAGE });
    },
  });

  const upload = async (image: Blob) => {
    if (isUploadingRef.current) return;

    isUploadingRef.current = true;

    try {
      await mutateAsync(image);
    } catch {
      // 안내는 onError가 한다.
    } finally {
      isUploadingRef.current = false;
    }
  };

  return { upload, isUploading: isPending };
}
