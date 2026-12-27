import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { cellKeyFromPoint } from './cell-key-from-point';
import { layOutGrid } from './lay-out-grid.fixture';

const originalElementFromPoint = document.elementFromPoint;

function createGrid(columns: string[], rows: string[]): HTMLElement {
  const grid = document.createElement('div');
  grid.innerHTML = [
    '<div data-time-grid-corner></div>',
    ...columns.map((date) => `<div data-time-grid-column-header="${date}"></div>`),
    ...rows.map((time) => `<div data-time-grid-row-header="${time}"></div>`),
    '<button data-cell-key="2026-07-10 18:00"></button>',
  ].join('');
  return grid;
}

describe('cellKeyFromPoint', () => {
  let grid: HTMLElement;

  beforeEach(() => {
    grid = createGrid(['2026-07-10', '2026-07-11', '2026-07-12'], ['18:00', '19:00', '20:00']);
    layOutGrid(grid);
  });

  afterEach(() => {
    document.elementFromPoint = originalElementFromPoint;
  });

  it('좌표 아래에 셀이 있으면 그 셀을 돌려준다', () => {
    document.elementFromPoint = () => grid.querySelector('[data-cell-key]');

    expect(cellKeyFromPoint(grid, 0, 0)).toBe('2026-07-10 18:00');
  });

  it('그리드 왼쪽 위로 벗어나면 첫 셀을 돌려준다', () => {
    expect(cellKeyFromPoint(grid, -100, -100)).toBe('2026-07-10 18:00');
  });

  it('그리드 오른쪽 아래로 벗어나면 화면에 보이는 마지막 셀을 돌려준다', () => {
    // 7/12 열은 그리드 오른쪽(172px) 밖에 가려져 있다.
    expect(cellKeyFromPoint(grid, 999, 999)).toBe('2026-07-11 20:00');
  });

  it('가로로 스크롤된 상태에서 시간 라벨 위에 있으면 라벨에 가려지지 않은 첫 열을 돌려준다', () => {
    layOutGrid(grid, { x: 60, y: 0 });

    expect(cellKeyFromPoint(grid, 10, 100)).toBe('2026-07-11 19:00');
  });

  it('레이아웃이 없으면 null을 돌려준다', () => {
    const emptyGrid = createGrid(['2026-07-10'], ['18:00']);

    expect(cellKeyFromPoint(emptyGrid, 10, 10)).toBeNull();
  });
});
