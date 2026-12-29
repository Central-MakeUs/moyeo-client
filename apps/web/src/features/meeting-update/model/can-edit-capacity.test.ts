import { describe, expect, it } from 'vitest';

import { canEditCapacity } from './can-edit-capacity';

describe('canEditCapacity', () => {
  it('최종 확정 전이면 true다', () => {
    expect(canEditCapacity({ isConfirmed: false })).toBe(true);
  });

  it('최종 확정됐으면 false다', () => {
    expect(canEditCapacity({ isConfirmed: true })).toBe(false);
  });
});
