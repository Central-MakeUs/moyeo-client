'use client';

import { useEffect, useEffectEvent, type RefObject } from 'react';

/** 스와이프로 볼 시작 위치(왼쪽 끝부터). 화면 좌우 여백과 같아 목록·시간표 드래그와 겹치지 않는다. */
const EDGE_WIDTH_PX = 20;
/** 이만큼 움직여야 가로인지 세로인지 판단한다. */
const DIRECTION_SLOP_PX = 8;
/** 이만큼 밀고 놓으면 뒤로 간다. 빠르게 튕기면 짧아도 된다. */
const MIN_DISTANCE_PX = 80;
const MIN_FLICK_DISTANCE_PX = 30;
const MIN_FLICK_SPEED_PX_PER_MS = 0.5;
const SETTLE_MS = 200;

interface Swipe {
  x: number;
  y: number;
  startedAt: number;
  /** 가로로 밀기 시작한 뒤에만 있다. */
  content: HTMLElement | null;
}

export interface UseEdgeSwipeBackOptions {
  /** 터치를 받을 화면. */
  screenRef: RefObject<HTMLElement | null>;
  /** 화면 안에서 손가락을 따라 움직일 부분. */
  contentSelector: string;
  /** `onSwipeStart` 뒤에 그려지는 이전 화면. 왼쪽에 붙어 함께 움직인다. 아직 없으면 건너뛴다. */
  previousSelector: string;
  /** 밀기 시작했다. 이전 화면을 화면 폭만큼 왼쪽에 그린다. */
  onSwipeStart: () => void;
  /** 제자리로 돌아왔다. 이전 화면을 지운다. */
  onSwipeCancel: () => void;
  /** `null`이면 밀어도 움직이지 않는다. */
  onSwipeBack: (() => void) | null;
}

/**
 * 왼쪽 끝에서 오른쪽으로 밀면 지금 화면과 이전 화면이 나란히 손가락을 따라 움직이고, 충분히 밀고 놓으면 `onSwipeBack`을 부른다.
 *
 * 화면을 닫는 스와이프는 스택이 처리한다. 이 훅은 화면 **안에서** 이전 단계로 갈 때 쓰고,
 * 둘이 함께 움직이지 않게 `usePreventSwipeBack`으로 스택 쪽을 막아 둔다.
 */
export function useEdgeSwipeBack({
  screenRef,
  contentSelector,
  previousSelector,
  onSwipeStart,
  onSwipeCancel,
  onSwipeBack,
}: UseEdgeSwipeBackOptions): void {
  const canSwipe = useEffectEvent(() => onSwipeBack !== null);
  const startSwipe = useEffectEvent(() => onSwipeStart());
  const cancelSwipe = useEffectEvent(() => onSwipeCancel());
  const swipeBack = useEffectEvent(() => onSwipeBack?.());

  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) {
      return;
    }

    let swipe: Swipe | null = null;
    let settleTimer: number | undefined;

    const findPrevious = (): HTMLElement | null =>
      screen.querySelector<HTMLElement>(previousSelector);

    const move = (content: HTMLElement, offset: number): void => {
      content.style.transform = `translate3d(${offset}px, 0, 0)`;

      const previous = findPrevious();
      if (previous) {
        previous.style.transform = `translate3d(${offset - screen.clientWidth}px, 0, 0)`;
      }
    };

    const settle = (content: HTMLElement, isCompleted: boolean): void => {
      const previous = findPrevious();
      for (const element of [content, previous]) {
        if (element) {
          element.style.transition = `transform ${SETTLE_MS}ms ease-out`;
        }
      }
      move(content, isCompleted ? screen.clientWidth : 0);
      settleTimer = window.setTimeout(() => {
        settleTimer = undefined;
        if (previous) {
          clearMotion(previous);
        }
        // 밀려나는 사이 막히면 이동할 수 없다. 내용이 사라진 채 남지 않게 되돌린다.
        if (isCompleted && canSwipe()) {
          swipeBack();
          return;
        }
        clearMotion(content);
        cancelSwipe();
      }, SETTLE_MS);
    };

    const handleTouchStart = (event: TouchEvent): void => {
      const touch = event.touches[0];
      if (event.touches.length !== 1 || !touch) {
        // 밀던 중에 다른 손가락이 닿으면 그만둔다.
        returnToPlace();
        return;
      }
      const isOnEdge = touch.clientX - screen.getBoundingClientRect().left <= EDGE_WIDTH_PX;
      if (!isOnEdge || settleTimer !== undefined || !canSwipe()) {
        return;
      }
      swipe = { x: touch.clientX, y: touch.clientY, startedAt: Date.now(), content: null };
    };

    const handleTouchMove = (event: TouchEvent): void => {
      const touch = event.touches[0];
      if (!swipe || !touch) {
        return;
      }
      const deltaX = touch.clientX - swipe.x;
      const deltaY = Math.abs(touch.clientY - swipe.y);

      if (!swipe.content) {
        if (Math.max(Math.abs(deltaX), deltaY) < DIRECTION_SLOP_PX) {
          return;
        }
        const content = screen.querySelector<HTMLElement>(contentSelector);
        if (deltaX <= deltaY || !content) {
          swipe = null;
          return;
        }
        blurActiveElement();
        content.style.transition = 'none';
        swipe.content = content;
        startSwipe();
      }
      move(swipe.content, Math.max(0, deltaX));
    };

    const handleTouchEnd = (event: TouchEvent): void => {
      const touch = event.changedTouches[0];
      if (!swipe?.content || !touch) {
        swipe = null;
        return;
      }
      const deltaX = touch.clientX - swipe.x;
      const speed = deltaX / Math.max(1, Date.now() - swipe.startedAt);
      const isFlick = deltaX >= MIN_FLICK_DISTANCE_PX && speed >= MIN_FLICK_SPEED_PX_PER_MS;
      settle(swipe.content, deltaX >= MIN_DISTANCE_PX || isFlick);
      swipe = null;
    };

    // Android 제스처 뒤로가기는 OS가 터치를 가져가며 touchcancel을 보내고 뒤로가기도 따로 보낸다.
    // 여기서도 뒤로 가면 두 단계를 되돌아가므로 제자리로만 돌린다.
    const returnToPlace = (): void => {
      if (swipe?.content) {
        settle(swipe.content, false);
      }
      swipe = null;
    };

    screen.addEventListener('touchstart', handleTouchStart, { passive: true });
    screen.addEventListener('touchmove', handleTouchMove, { passive: true });
    screen.addEventListener('touchend', handleTouchEnd, { passive: true });
    screen.addEventListener('touchcancel', returnToPlace, { passive: true });
    return () => {
      window.clearTimeout(settleTimer);
      screen.removeEventListener('touchstart', handleTouchStart);
      screen.removeEventListener('touchmove', handleTouchMove);
      screen.removeEventListener('touchend', handleTouchEnd);
      screen.removeEventListener('touchcancel', returnToPlace);
    };
  }, [screenRef, contentSelector, previousSelector]);
}

/** 입력창에 포커스가 남아 있으면 iOS가 움직이는 화면을 밀어 올린다. */
function blurActiveElement(): void {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

function clearMotion(element: HTMLElement): void {
  element.style.transition = '';
  element.style.transform = '';
}
