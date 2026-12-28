import { parse } from 'date-fns';

/** 점에서 사각형까지의 거리(제곱). 안에 있으면 0. */
function squaredDistance(rect: DOMRect, x: number, y: number): number {
  const dx = Math.max(rect.left - x, 0, x - rect.right);
  const dy = Math.max(rect.top - y, 0, y - rect.bottom);
  return dx * dx + dy * dy;
}

/**
 * 화면 좌표(x, y)에 해당하는 달력 날짜. 셀 밖이면 **가장 가까운 날짜**를 돌려준다.
 *
 * 비활성 날짜도 돌려준다. 드래그의 끝점으로는 유효하고, 결과에서 빼는 것은 호출부가 한다.
 * 함께 보이는 이전·다음 달 날짜도 후보다. 빼면 그 날짜 위를 지나 밖으로 나갈 때 이번 달로 튄다.
 * 레이아웃이 없으면(jsdom) null.
 */
export function dateFromPoint(calendar: Element, x: number, y: number): Date | null {
  const hit = document.elementFromPoint?.(x, y)?.closest('[data-date]');
  const cell = hit && calendar.contains(hit) ? hit : findNearestCell(calendar, x, y);
  const iso = cell?.getAttribute('data-date');

  return iso ? parse(iso, 'yyyy-MM-dd', new Date()) : null;
}

function findNearestCell(calendar: Element, x: number, y: number): Element | null {
  let nearest: Element | null = null;
  let nearestDistance = Infinity;

  for (const cell of calendar.querySelectorAll('[data-date]')) {
    const rect = cell.getBoundingClientRect();
    if (rect.width === 0) continue;

    const distance = squaredDistance(rect, x, y);
    if (distance < nearestDistance) {
      nearest = cell;
      nearestDistance = distance;
    }
  }

  return nearest;
}
