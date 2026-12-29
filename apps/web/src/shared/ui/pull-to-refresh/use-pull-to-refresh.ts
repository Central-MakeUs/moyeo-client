'use client';

import { type RefObject, useEffect, useEffectEvent, useRef, useState } from 'react';

import {
  applyPullResistance,
  canScrollUpFrom,
  type PullDirection,
  resolvePullDirection,
} from './pull-gesture';

// 당김 거리와 저항은 당근 SEED Design의 PullToRefresh 기본값을 따른다.
export const PULL_THRESHOLD_PX = 88;
const DISPLACEMENT_MULTIPLIER = 0.75;
const DIRECTION_LOCK_DISTANCE_PX = 6;
/** 응답이 빨라도 스피너가 깜빡이고 사라지지 않게 한다. */
export const MIN_REFRESH_DURATION_MS = 600;
/** 조회는 실패하면 여러 번 재시도해 1분 넘게 걸릴 수 있다. 그 전에 실패로 알린다. */
export const REFRESH_TIMEOUT_MS = 10_000;

export type PullStatus = 'idle' | 'pulling' | 'canRelease' | 'refreshing';

export interface PullState {
  status: PullStatus;
  /** 콘텐츠를 아래로 옮길 거리(px). */
  distance: number;
}

interface TouchGesture {
  startX: number;
  startY: number;
  direction: PullDirection;
  distance: number;
}

interface UsePullToRefreshOptions {
  containerRef: RefObject<HTMLElement | null>;
  onRefresh: () => Promise<unknown>;
  onRefreshError: (error: unknown) => void;
}

const IDLE_STATE: PullState = { status: 'idle', distance: 0 };

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function rejectAfterTimeout(): Promise<never> {
  await wait(REFRESH_TIMEOUT_MS);
  throw new Error('새로고침 제한 시간을 넘겼다');
}

/**
 * 컨테이너를 아래로 당기는 터치를 추적해 새로고침 상태를 돌려준다.
 *
 * 위로 스크롤할 내용이 남아 있거나 새로고침 중이면 당김을 받지 않는다. `onRefresh`가 실패하거나
 * 제한 시간을 넘기면 `onRefreshError`를 부르고 제자리로 돌아간다. 이때 요청 자체는 취소하지 않는다.
 */
export function usePullToRefresh({
  containerRef,
  onRefresh,
  onRefreshError,
}: UsePullToRefreshOptions): PullState {
  const [pullState, setPullState] = useState<PullState>(IDLE_STATE);
  const isRefreshingRef = useRef(false);
  const gestureRef = useRef<TouchGesture | null>(null);

  // 기다리는 사이 바뀐 화면 상태를 보고 알릴지 정하도록 최신 콜백을 부른다.
  const reportError = useEffectEvent((error: unknown) => onRefreshError(error));

  const runRefresh = useEffectEvent(async () => {
    isRefreshingRef.current = true;
    setPullState({ status: 'refreshing', distance: PULL_THRESHOLD_PX });
    const minimumDuration = wait(MIN_REFRESH_DURATION_MS);

    try {
      await Promise.race([onRefresh(), rejectAfterTimeout()]);
    } catch (error) {
      // 바로 실패해도 스피너가 도는 중에 실패를 먼저 알리지 않는다.
      await minimumDuration;
      reportError(error);
    } finally {
      await minimumDuration;
      isRefreshingRef.current = false;
      setPullState(IDLE_STATE);
    }
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    function handleTouchStart(event: TouchEvent) {
      const [touch] = event.touches;
      if (isRefreshingRef.current || !touch) {
        return;
      }
      // 두 번째 손가락이 닿으면 확대 같은 다른 동작이다. 당기던 중이면 접는다.
      if (event.touches.length > 1) {
        cancelPull();
        return;
      }
      if (event.target instanceof Element && canScrollUpFrom(event.target)) {
        return;
      }

      gestureRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        direction: 'undecided',
        distance: 0,
      };
    }

    function handleTouchMove(event: TouchEvent) {
      const gesture = gestureRef.current;
      const [touch] = event.touches;
      if (!gesture || !touch || gesture.direction === 'ignore') {
        return;
      }

      const deltaX = touch.clientX - gesture.startX;
      const deltaY = touch.clientY - gesture.startY;

      if (gesture.direction === 'undecided') {
        gesture.direction = resolvePullDirection(deltaX, deltaY, DIRECTION_LOCK_DISTANCE_PX);
        if (gesture.direction !== 'pull') {
          return;
        }
      }

      // 당기는 동안 브라우저 스크롤과 고무줄 효과가 함께 일어나지 않게 한다.
      if (event.cancelable) {
        event.preventDefault();
      }

      gesture.distance = applyPullResistance(
        Math.max(deltaY, 0) * DISPLACEMENT_MULTIPLIER,
        PULL_THRESHOLD_PX
      );
      setPullState({
        status: gesture.distance >= PULL_THRESHOLD_PX ? 'canRelease' : 'pulling',
        distance: gesture.distance,
      });
    }

    function handleTouchEnd() {
      const releasedGesture = gestureRef.current;
      gestureRef.current = null;

      if (releasedGesture?.direction !== 'pull') {
        return;
      }
      if (releasedGesture.distance < PULL_THRESHOLD_PX) {
        setPullState(IDLE_STATE);
        return;
      }
      void runRefresh();
    }

    function cancelPull() {
      const canceledGesture = gestureRef.current;
      gestureRef.current = null;

      if (canceledGesture?.direction === 'pull') {
        setPullState(IDLE_STATE);
      }
    }

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    // preventDefault를 하려면 passive가 아니어야 한다. React의 onTouchMove는 passive로 등록된다.
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd);
    container.addEventListener('touchcancel', cancelPull);

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', cancelPull);
    };
  }, [containerRef]);

  return pullState;
}
