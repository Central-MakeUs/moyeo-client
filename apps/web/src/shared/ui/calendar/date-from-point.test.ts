import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { dateFromPoint } from './date-from-point';

// jsdom에는 elementFromPoint가 없어 직접 mock을 심는다(레이아웃이 없어 원래 null).
const elementFromPoint = vi.fn<(x: number, y: number) => Element | null>();
const originalElementFromPoint = document.elementFromPoint;

beforeEach(() => {
  elementFromPoint.mockReset();
  document.elementFromPoint = elementFromPoint;
});

afterEach(() => {
  document.elementFromPoint = originalElementFromPoint;
});

/** 셀을 가로로 40px씩 늘어놓은 달력. */
function createCalendar(cells: { date: string; isOutside?: boolean }[], cellWidth = 40) {
  const calendar = document.createElement('div');
  cells.forEach(({ date, isOutside = false }, index) => {
    const cell = document.createElement('button');
    cell.setAttribute('data-date', date);
    cell.setAttribute('data-outside', String(isOutside));
    cell.getBoundingClientRect = () => new DOMRect(index * cellWidth, 0, cellWidth, cellWidth);
    calendar.append(cell);
  });
  return calendar;
}

describe('dateFromPoint', () => {
  it('좌표 아래에 날짜 셀이 있으면 그 날짜를 돌려준다', () => {
    const calendar = createCalendar([{ date: '2026-07-13' }, { date: '2026-07-14' }]);
    elementFromPoint.mockReturnValue(calendar.lastElementChild);

    expect(dateFromPoint(calendar, 10, 20)).toEqual(new Date(2026, 6, 14));
  });

  it('셀 밖이면 가장 가까운 날짜를 돌려준다', () => {
    const calendar = createCalendar([{ date: '2026-07-13' }, { date: '2026-07-14' }]);
    elementFromPoint.mockReturnValue(null);

    expect(dateFromPoint(calendar, 999, 20)).toEqual(new Date(2026, 6, 14));
    expect(dateFromPoint(calendar, -50, -50)).toEqual(new Date(2026, 6, 13));
  });

  it('셀 밖이면 함께 보이는 다른 달 날짜도 가까운 순서로 돌려준다', () => {
    const calendar = createCalendar([
      { date: '2026-12-31', isOutside: true },
      { date: '2027-01-01' },
    ]);
    elementFromPoint.mockReturnValue(null);

    expect(dateFromPoint(calendar, 20, -50)).toEqual(new Date(2026, 11, 31));
    expect(dateFromPoint(calendar, 60, -50)).toEqual(new Date(2027, 0, 1));
  });

  it('레이아웃이 없으면 null을 돌려준다', () => {
    const calendar = createCalendar([{ date: '2026-07-13' }], 0);
    elementFromPoint.mockReturnValue(null);

    expect(dateFromPoint(calendar, 5, 5)).toBeNull();
  });
});
