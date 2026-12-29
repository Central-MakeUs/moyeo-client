import type * as React from 'react';

import { Skeleton } from '@/shared/ui/skeleton';

/** 약속 정보 수정 화면의 자리표시자. 입력 칸 세 개와 사진 추가 버튼의 크기를 따른다. */
export function EditMeetingInfoSkeleton(): React.JSX.Element {
  return (
    <div role="status" aria-label="약속 정보를 불러오는 중" className="flex flex-col gap-7">
      <div className="flex flex-col gap-4">
        <Skeleton variant="text" textStyle="bold-14" className="ml-1 w-16" />
        <Skeleton className="h-17 w-full rounded-12" />
        <Skeleton className="h-23 w-full rounded-12" />
        <Skeleton className="h-17 w-full rounded-12" />
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton variant="text" textStyle="bold-14" className="ml-1 w-16" />
        <Skeleton className="size-20 rounded-12" />
      </div>
    </div>
  );
}
