import { afterEach, describe, expect, it } from 'vitest';

import { canScrollUpFrom, resolvePullDirection } from './pull-gesture';

describe('canScrollUpFrom', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  function createScrollTree() {
    document.body.innerHTML = `
      <div id="outer" style="overflow-y: auto">
        <div id="inner" style="overflow-y: auto"><button id="target">항목</button></div>
      </div>
    `;
    return {
      outer: document.getElementById('outer')!,
      inner: document.getElementById('inner')!,
      target: document.getElementById('target')!,
    };
  }

  it('모든 영역이 맨 위면 false다', () => {
    expect(canScrollUpFrom(createScrollTree().target)).toBe(false);
  });

  it.each(['outer', 'inner'] as const)('%s 영역이 내려가 있으면 true다', (area) => {
    const tree = createScrollTree();
    tree[area].scrollTop = 40;

    expect(canScrollUpFrom(tree.target)).toBe(true);
  });

  it('손가락으로 스크롤할 수 없는 영역은 내려가 있어도 무시한다', () => {
    const { inner, target } = createScrollTree();
    inner.style.overflowY = 'hidden';
    inner.scrollTop = 40;

    expect(canScrollUpFrom(target)).toBe(false);
  });
});

describe('resolvePullDirection', () => {
  it.each([
    { name: '기준보다 적게 움직이면', deltaX: 3, deltaY: 4, expected: 'undecided' },
    { name: '아래로 더 많이 움직이면', deltaX: 2, deltaY: 10, expected: 'pull' },
    { name: '가로로 더 많이 움직이면', deltaX: 12, deltaY: 8, expected: 'ignore' },
    { name: '위로 움직이면', deltaX: 0, deltaY: -10, expected: 'ignore' },
  ])('$name $expected다', ({ deltaX, deltaY, expected }) => {
    expect(resolvePullDirection(deltaX, deltaY, 6)).toBe(expected);
  });
});
