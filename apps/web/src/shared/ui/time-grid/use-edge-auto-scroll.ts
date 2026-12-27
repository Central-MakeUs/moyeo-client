'use client';

import * as React from 'react';

/** 가장자리에서 이 거리(px) 안으로 들어오면 스크롤을 시작한다. */
const EDGE_THRESHOLD = 48;
/** 프레임당 최대 이동량(px). */
const MAX_STEP = 14;

/** 스크롤 가능한 가장 가까운 조상. 없으면 null. */
function findScrollParent(element: Element | null, axis: 'x' | 'y'): HTMLElement | null {
  const overflowKey = axis === 'x' ? 'overflowX' : 'overflowY';
  const sizeKey = axis === 'x' ? 'scrollWidth' : 'scrollHeight';
  const clientKey = axis === 'x' ? 'clientWidth' : 'clientHeight';

  let current = element as HTMLElement | null;

  while (current) {
    const overflow = getComputedStyle(current)[overflowKey];
    const scrollable = overflow === 'auto' || overflow === 'scroll';

    if (scrollable && current[sizeKey] > current[clientKey]) return current;

    current = current.parentElement;
  }

  return null;
}

/** 가장자리와의 거리 → 이동량. 가까울수록 빠르고, 가장자리를 벗어나면 최대 속도로 고정한다. */
function edgeVelocity(position: number, min: number, max: number): number {
  if (position < min + EDGE_THRESHOLD) {
    const ratio = Math.min((min + EDGE_THRESHOLD - position) / EDGE_THRESHOLD, 1);
    return -Math.ceil(ratio * MAX_STEP);
  }

  if (position > max - EDGE_THRESHOLD) {
    const ratio = Math.min((position - (max - EDGE_THRESHOLD)) / EDGE_THRESHOLD, 1);
    return Math.ceil(ratio * MAX_STEP);
  }

  return 0;
}

export interface UseEdgeAutoScrollResult {
  /** 드래그 중 포인터가 움직일 때마다 좌표를 넘긴다. */
  track: (x: number, y: number) => void;
  /** 드래그가 끝나면 호출해 루프를 멈춘다. */
  stop: () => void;
}

/**
 * 드래그 중 포인터가 가장자리에 닿으면 스크롤을 굴린다.
 *
 * 가로는 그리드 자신(`overflow-x-auto`), 세로는 **그리드 밖의 스크롤 조상**(위저드 본문)이
 * 담당하므로 축마다 다른 컨테이너를 찾아 각각 스크롤한다.
 * 이 분리가 없으면 세로로 끌었을 때 스크롤할 대상이 없어 아무 일도 일어나지 않는다.
 *
 * `onScroll`은 스크롤한 프레임마다 마지막 포인터 좌표로 호출된다. 포인터가 멈춰 있으면
 * pointermove가 오지 않아, 호출부가 새로 드러난 셀을 알 방법이 이것뿐이다.
 */
export function useEdgeAutoScroll(
  gridElement: HTMLElement | null,
  onScroll?: (x: number, y: number) => void
): UseEdgeAutoScrollResult {
  const onScrollRef = React.useRef(onScroll);
  onScrollRef.current = onScroll;

  const pointRef = React.useRef<{ x: number; y: number } | null>(null);
  const frameRef = React.useRef<number | null>(null);

  const stop = React.useCallback(() => {
    pointRef.current = null;

    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  }, []);

  const track = React.useCallback(
    (x: number, y: number) => {
      pointRef.current = { x, y };
      if (frameRef.current !== null || !gridElement) return;

      const horizontal = gridElement.scrollWidth > gridElement.clientWidth ? gridElement : null;
      const vertical = findScrollParent(gridElement, 'y');

      const step = () => {
        const point = pointRef.current;
        if (!point) {
          frameRef.current = null;
          return;
        }

        let didScroll = false;

        if (horizontal) {
          const rect = horizontal.getBoundingClientRect();
          const dx = edgeVelocity(point.x, rect.left, rect.right);
          if (dx !== 0) {
            const before = horizontal.scrollLeft;
            horizontal.scrollLeft += dx;
            didScroll = horizontal.scrollLeft !== before;
          }
        }

        if (vertical) {
          const rect = vertical.getBoundingClientRect();
          const dy = edgeVelocity(point.y, rect.top, rect.bottom);
          if (dy !== 0) {
            const before = vertical.scrollTop;
            vertical.scrollTop += dy;
            didScroll = didScroll || vertical.scrollTop !== before;
          }
        }

        if (didScroll) onScrollRef.current?.(point.x, point.y);

        frameRef.current = requestAnimationFrame(step);
      };

      frameRef.current = requestAnimationFrame(step);
    },
    [gridElement]
  );

  React.useEffect(() => stop, [stop]);

  return { track, stop };
}
