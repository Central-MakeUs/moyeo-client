import { describe, expect, it } from 'vitest';

import { toOutputSize } from './image-crop';

const MAX_EDGE = 1440;

describe('toOutputSize', () => {
  it('2400×1440 영역을 최대 1440으로 줄이면 1440×864를 반환한다', () => {
    expect(toOutputSize({ x: 0, y: 0, width: 2400, height: 1440 }, MAX_EDGE)).toEqual({
      width: 1440,
      height: 864,
    });
  });

  it('640×384 영역은 확대하지 않고 그대로 반환한다', () => {
    expect(toOutputSize({ x: 10, y: 20, width: 640, height: 384 }, MAX_EDGE)).toEqual({
      width: 640,
      height: 384,
    });
  });

  it('1000×1000 영역은 1:1을 유지한 채 그대로 반환한다', () => {
    expect(toOutputSize({ x: 0, y: 0, width: 1000, height: 1000 }, MAX_EDGE)).toEqual({
      width: 1000,
      height: 1000,
    });
  });
});
