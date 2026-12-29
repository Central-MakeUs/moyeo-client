'use client';

import { type ReactNode, type TransitionEvent, useRef, useState } from 'react';

import { cn } from '@/shared/lib/cn';
import { useStackScreen } from '@/shared/lib/navigation';
import { toast } from '@/shared/ui/toast';

import { RefreshIndicator, type RefreshIndicatorProps } from './refresh-indicator';
import { PULL_THRESHOLD_PX, type PullStatus, usePullToRefresh } from './use-pull-to-refresh';

export const PULL_TO_REFRESH_FAILURE_MESSAGE = '새로고침에 실패했어요. 다시 시도해 주세요.';
const FAILURE_TOAST_ID = 'pull-to-refresh-failure';

// 손가락을 따라갈 때는 바로 옮기고, 놓은 뒤에만 부드럽게 움직인다.
// 동작 줄이기에서 transition을 없애면 transitionend가 오지 않아 접힘이 끝난 줄 모른다. 1ms로 둔다.
const SETTLE_TRANSITION_CLASS =
  'transition-transform duration-300 ease-out motion-reduce:duration-1';

export interface PullToRefreshProps {
  /** 거부하거나 제한 시간을 넘기면 실패 토스트를 띄운다. */
  onRefresh: () => Promise<unknown>;
  /** 당겨도 움직이지 않는 윗부분. 여기서 시작한 터치로도 당길 수 있다. */
  header?: ReactNode;
  children: ReactNode;
  className?: string;
  /** 스피너 위치를 옮길 때. 기본은 `children`의 맨 위다. */
  indicatorClassName?: string;
  indicatorTone?: RefreshIndicatorProps['tone'];
}

/**
 * 콘텐츠를 아래로 당겼다 놓으면 `onRefresh`를 실행한다. 스크롤되는 영역 안에 둔다.
 *
 * 당기는 동안 콘텐츠에 `transform`이 걸려 안쪽의 `position: fixed` 요소도 함께 움직인다.
 * 고정 버튼은 밖에 둔다.
 */
export function PullToRefresh({
  onRefresh,
  header,
  children,
  className,
  indicatorClassName,
  indicatorTone,
}: PullToRefreshProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { isActive } = useStackScreen();

  // 기다리는 동안 다른 화면을 열었으면 그 화면에 실패 토스트를 띄우지 않는다.
  function handleRefreshError() {
    if (isActive) {
      toast.add({ id: FAILURE_TOAST_ID, description: PULL_TO_REFRESH_FAILURE_MESSAGE });
    }
  }

  const { status, distance } = usePullToRefresh({
    containerRef,
    onRefresh,
    onRefreshError: handleRefreshError,
  });

  // 새로고침이 끝나고 접히는 동안에도 계속 돌린다. 상태만 보면 접히기 전에 먼저 사라진다.
  const [isCollapsing, setCollapsing] = useState(false);
  const [previousStatus, setPreviousStatus] = useState<PullStatus>(status);
  if (status !== previousStatus) {
    setPreviousStatus(status);
    setCollapsing(previousStatus === 'refreshing');
  }

  const isDragging = status === 'pulling' || status === 'canRelease';
  const isSpinning = status === 'refreshing' || isCollapsing;

  function handleContentTransitionEnd(event: TransitionEvent<HTMLDivElement>) {
    // 안쪽 요소의 transition이 올라온 것은 무시한다.
    if (event.target === event.currentTarget) {
      setCollapsing(false);
    }
  }

  return (
    <div
      ref={containerRef}
      data-slot="pull-to-refresh"
      data-status={status}
      className={cn('relative flex flex-col', className)}
    >
      {header}
      <div className="relative flex flex-1 flex-col">
        <div
          aria-hidden="true"
          className={cn('absolute inset-x-0 top-0 h-22 overflow-hidden', indicatorClassName)}
        >
          <div
            className={cn(
              'flex h-full items-center justify-center',
              !isDragging && SETTLE_TRANSITION_CLASS
            )}
            style={{
              transform: `translateY(${Math.min(distance, PULL_THRESHOLD_PX) - PULL_THRESHOLD_PX}px)`,
            }}
          >
            <RefreshIndicator
              progress={isSpinning ? 1 : Math.min(distance / PULL_THRESHOLD_PX, 1)}
              isRefreshing={isSpinning}
              tone={indicatorTone}
            />
          </div>
        </div>
        <div
          className={cn('relative flex flex-1 flex-col', !isDragging && SETTLE_TRANSITION_CLASS)}
          style={{ transform: distance > 0 ? `translateY(${distance}px)` : undefined }}
          onTransitionEnd={handleContentTransitionEnd}
        >
          {children}
        </div>
      </div>
      <span role="status" className="sr-only">
        {status === 'refreshing' ? '새로고침 중' : ''}
      </span>
    </div>
  );
}
