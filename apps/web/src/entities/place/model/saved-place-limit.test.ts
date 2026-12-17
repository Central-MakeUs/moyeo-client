import { describe, expect, it } from 'vitest';

import { hasReachedSavedPlaceLimit } from './saved-place-limit';

describe('hasReachedSavedPlaceLimit', () => {
  it('저장 개수가 2, 3, 4면 false, true, true를 반환한다', () => {
    expect([2, 3, 4].map(hasReachedSavedPlaceLimit)).toEqual([false, true, true]);
  });
});
