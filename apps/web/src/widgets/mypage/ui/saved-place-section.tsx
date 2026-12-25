'use client';

import type * as React from 'react';

import { cn } from '@/shared/lib/cn';
import { toast } from '@/shared/ui';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  hasReachedSavedPlaceLimit,
  SAVED_PLACE_LIMIT_MESSAGE,
  useSavedPlacesQuery,
  type SavedPlace,
} from '@/entities/place';

import { EditableSavedPlaceList } from './editable-saved-place-list';

const LIMIT_TOAST_ID = 'saved-place-limit';

export interface SavedPlaceSectionProps {
  /** `출발지 추가` 링크 목적지. */
  addHref: string;
}

/** 마이페이지 `저장된 출발지` 영역 (Figma `89:3430`, 빈 상태 `89:3480`). */
export function SavedPlaceSection({ addHref }: SavedPlaceSectionProps): React.JSX.Element {
  const { places, isLoading, isError, refetch } = useSavedPlacesQuery();

  return (
    <section aria-labelledby="saved-place-title" className="flex w-full flex-col gap-3">
      <h2 id="saved-place-title" className="px-1 text-bold-14 text-neutral-400">
        저장된 출발지
      </h2>
      <SavedPlaceContent
        places={places}
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        addHref={addHref}
      />
    </section>
  );
}

interface SavedPlaceContentProps {
  places: SavedPlace[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  addHref: string;
}

function SavedPlaceContent({
  places,
  isLoading,
  isError,
  onRetry,
  addHref,
}: SavedPlaceContentProps): React.JSX.Element {
  if (isLoading) {
    return (
      <div role="status" aria-label="저장된 출발지를 불러오는 중" className="flex flex-col gap-2.5">
        <Skeleton className="h-[69px] w-full rounded-10" />
      </div>
    );
  }

  if (isError) {
    return (
      // 시안 89:3940 — app/error.tsx 와 같은 재시도 블록
      <div className="flex flex-col items-center gap-5 rounded-10 bg-neutral-0 py-10">
        <Icon name="error" size={50} />
        <p className="text-center text-semibold-16 text-neutral-700">결과를 불러오지 못했어요</p>
        <Button
          type="button"
          variant="outline"
          onClick={onRetry}
          className="gap-0.5 px-7 text-semibold-14 text-neutral-500"
        >
          <span className="flex size-6 items-center justify-center">
            <Icon name="undo" size={12} />
          </span>
          다시 시도하기
        </Button>
      </div>
    );
  }

  const isEmpty = places.length === 0;

  return (
    <div className="flex flex-col gap-1">
      {!isEmpty && <EditableSavedPlaceList places={places} />}
      <AddSavedPlaceAction
        href={addHref}
        isLimitReached={hasReachedSavedPlaceLimit(places.length)}
        className={cn(isEmpty && 'border border-neutral-50 bg-neutral-0')}
      />
    </div>
  );
}

interface AddSavedPlaceActionProps {
  href: string;
  isLimitReached: boolean;
  className?: string;
}

/** 최대 개수면 버튼을 숨기지 않고, 눌렀을 때 왜 추가할 수 없는지 알린다. */
function AddSavedPlaceAction({
  href,
  isLimitReached,
  className,
}: AddSavedPlaceActionProps): React.JSX.Element {
  const actionClassName = cn(
    'flex h-12 w-full items-center justify-center gap-0.5 rounded-8 px-7 py-3 text-semibold-14 text-neutral-400 outline-none focus-visible:ring-3 focus-visible:ring-accessible-300',
    className
  );
  const content = (
    <>
      <Icon name="plus" size={24} className="text-neutral-100" />
      출발지 추가
    </>
  );

  if (isLimitReached) {
    return (
      <button
        type="button"
        onClick={() => toast.add({ id: LIMIT_TOAST_ID, description: SAVED_PLACE_LIMIT_MESSAGE })}
        className={actionClassName}
      >
        {content}
      </button>
    );
  }

  return (
    <AppLink href={href} className={actionClassName}>
      {content}
    </AppLink>
  );
}
