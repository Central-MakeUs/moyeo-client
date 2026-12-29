const SCROLLABLE_OVERFLOW_VALUES = new Set(['auto', 'scroll']);

/** 터치한 요소와 그 조상 중에 손가락으로 더 위로 스크롤할 수 있는 영역이 있는지 확인한다. */
export function canScrollUpFrom(target: Element): boolean {
  let element: Element | null = target;

  while (element) {
    // scrollTop이 있어도 overflow: hidden이면 손가락으로 스크롤할 수 없다.
    if (
      element.scrollTop > 0 &&
      SCROLLABLE_OVERFLOW_VALUES.has(getComputedStyle(element).overflowY)
    ) {
      return true;
    }
    element = element.parentElement;
  }

  return false;
}

export type PullDirection = 'undecided' | 'pull' | 'ignore';

/**
 * 터치 시작점에서 움직인 방향으로 당겨서 새로고침인지 정한다.
 *
 * @param lockDistance 방향을 확정하기 전에 필요한 최소 이동 거리.
 */
export function resolvePullDirection(
  deltaX: number,
  deltaY: number,
  lockDistance: number
): PullDirection {
  if (Math.abs(deltaX) < lockDistance && Math.abs(deltaY) < lockDistance) {
    return 'undecided';
  }
  if (Math.abs(deltaX) > Math.abs(deltaY) || deltaY < 0) {
    return 'ignore';
  }

  return 'pull';
}

/**
 * 기준 거리까지는 그대로 두고, 넘으면 점점 덜 움직이게 한다. 아무리 당겨도 기준의 1.5배를 넘지 않는다.
 */
export function applyPullResistance(distance: number, threshold: number): number {
  if (distance <= threshold) {
    return distance;
  }
  const maxOvershoot = threshold / 2;
  const overshoot = distance - threshold;

  return threshold + maxOvershoot * (1 - Math.exp(-overshoot / maxOvershoot));
}
