'use client';

import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getMyProfileImageQueryKey, saveMyProfileImage } from '@/shared/api';
import { toast } from '@/shared/ui';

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

      // 사진을 바꿔도 주소가 같아 다시 조회하면 캐시된 옛 사진이 올 수 있다. 올린 사진을 그대로 쓴다.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, image);
    },
    onError: () => {
      toast.add({ description: '프로필 사진 변경에 실패했어요.' });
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
