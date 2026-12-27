/**
 * jsdom에 없는 레이아웃을 시간표에 입힌다. 테스트 전용.
 * 라벨 열 52px · 날짜 열 60px, 헤더 행 40px · 시간 행 40px. 그리드가 (0, 0)에서 시작한다.
 */
export function layOutGrid(grid: Element, scroll: { x: number; y: number } = { x: 0, y: 0 }): void {
  const setRect = (
    element: Element | null,
    x: number,
    y: number,
    width: number,
    height: number
  ) => {
    if (element) element.getBoundingClientRect = () => new DOMRect(x, y, width, height);
  };

  setRect(grid, 0, 0, 172, 160);
  setRect(grid.querySelector('[data-time-grid-corner]'), 0, 0, 52, 40);
  grid.querySelectorAll('[data-time-grid-column-header]').forEach((header, index) => {
    setRect(header, 52 + index * 60 - scroll.x, 0, 60, 40);
  });
  grid.querySelectorAll('[data-time-grid-row-header]').forEach((header, index) => {
    setRect(header, 0, 40 + index * 40 - scroll.y, 52, 40);
  });
  document.elementFromPoint = () => null;
}
