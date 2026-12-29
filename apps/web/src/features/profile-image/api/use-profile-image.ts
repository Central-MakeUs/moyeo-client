'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';

import { getMyProfileImage, getMyProfileImageQueryKey, type ErrorType } from '@/shared/api';

async function fetchProfileImage(signal: AbortSignal): Promise<Blob | null> {
  try {
    return await getMyProfileImage(undefined, signal);
  } catch (error) {
    // 사진을 등록하지 않은 회원이다. 오류가 아니라 "없음"으로 다뤄 재시도하지 않는다.
    if ((error as ErrorType<unknown>).response?.status === 404) {
      return null;
    }
    throw error;
  }
}

/**
 * 내 프로필 사진을 `<img src>`에 넣을 수 있는 주소로 준다. 없거나 불러오지 못하면 null이다.
 *
 * `isLoading`은 사진이 있는지 아직 모르거나, 받은 사진의 임시 주소를 만드는 중일 때 true다.
 *
 * 조회에 인증이 필요해 API 주소를 `src`에 바로 쓸 수 없다. 파일로 받아 임시 주소를 만든다.
 */
export function useProfileImage(): { imageUrl: string | null; isLoading: boolean } {
  const { data: image = null, isPending } = useQuery({
    queryKey: getMyProfileImageQueryKey(),
    queryFn: ({ signal }) => fetchProfileImage(signal),
    // 내 사진은 나만 바꾸고, 바꾸면 업로드 훅이 이 값을 갱신한다. 다시 받으면 같은 사진이 깜빡인다.
    staleTime: Infinity,
  });
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);

  // 임시 주소는 브라우저가 들고 있는 자원이라 사진이 바뀌거나 화면을 벗어나면 풀어 줘야 한다.
  React.useEffect(() => {
    if (image === null) {
      setImageUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(image);
    setImageUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [image]);

  return { imageUrl, isLoading: isPending || (image !== null && imageUrl === null) };
}
