import { toCellKey } from './cell-key';

interface Span {
  start: number;
  end: number;
}

/** 보이는 구간(visible)에 걸친 헤더 중 position에 가장 가까운 것의 속성 값. 없으면 null. */
function findNearestHeader(
  headers: Iterable<Element>,
  attribute: string,
  position: number,
  visible: Span,
  toSpan: (rect: DOMRect) => Span
): string | null {
  let nearest: string | null = null;
  let nearestDistance = Infinity;

  for (const header of headers) {
    const { start, end } = toSpan(header.getBoundingClientRect());
    if (end <= visible.start || start >= visible.end) continue;

    const distance = Math.max(start - position, 0, position - end);
    if (distance < nearestDistance) {
      nearest = header.getAttribute(attribute);
      nearestDistance = distance;
    }
  }

  return nearest;
}

/**
 * 화면 좌표(x, y)에 해당하는 시간표 셀 키. 셀 밖이면 **보이는 셀 중 가장 가까운 셀**을 돌려준다.
 *
 * 열은 날짜 헤더, 행은 시간 라벨의 위치로 따로 찾는다. 셀 전부를 재지 않아도 되고,
 * 고정 헤더·라벨 위로 드래그해도(왼쪽·위쪽 자동 스크롤) 그 옆의 보이는 셀이 나온다.
 * 레이아웃이 없으면(jsdom) null.
 */
export function cellKeyFromPoint(grid: Element, x: number, y: number): string | null {
  const hit = document.elementFromPoint?.(x, y)?.closest('[data-cell-key]');
  if (hit && grid.contains(hit)) return hit.getAttribute('data-cell-key');

  const corner = grid.querySelector('[data-time-grid-corner]')?.getBoundingClientRect();
  if (!corner) return null;

  const bounds = grid.getBoundingClientRect();
  const date = findNearestHeader(
    grid.querySelectorAll('[data-time-grid-column-header]'),
    'data-time-grid-column-header',
    x,
    { start: corner.right, end: bounds.right },
    (rect) => ({ start: rect.left, end: rect.right })
  );
  const time = findNearestHeader(
    grid.querySelectorAll('[data-time-grid-row-header]'),
    'data-time-grid-row-header',
    y,
    { start: corner.bottom, end: bounds.bottom },
    (rect) => ({ start: rect.top, end: rect.bottom })
  );

  return date && time ? toCellKey(date, time) : null;
}
