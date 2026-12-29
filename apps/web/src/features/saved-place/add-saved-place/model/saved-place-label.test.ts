import { describe, expect, it } from 'vitest';

import { toSavedPlaceLabel } from './saved-place-label';

describe('toSavedPlaceLabel', () => {
  it("{ chip: 'HOME' }이면 { alias: '집', category: 'HOME' }을 반환한다", () => {
    expect(toSavedPlaceLabel({ chip: 'HOME' })).toEqual({ alias: '집', category: 'HOME' });
  });

  it("{ chip: 'WORK' }이면 { alias: '회사', category: 'WORK' }를 반환한다", () => {
    expect(toSavedPlaceLabel({ chip: 'WORK' })).toEqual({ alias: '회사', category: 'WORK' });
  });

  it("{ chip: 'OTHER', customName: '  모여네 집  ' }이면 { alias: '모여네 집', category: 'OTHER' }를 반환한다", () => {
    expect(toSavedPlaceLabel({ chip: 'OTHER', customName: '  모여네 집  ' })).toEqual({
      alias: '모여네 집',
      category: 'OTHER',
    });
  });

  it('{ chip: null }이면 null을 반환한다', () => {
    expect(toSavedPlaceLabel({ chip: null })).toBeNull();
  });

  it("{ chip: 'OTHER', customName: '   ' }이면 null을 반환한다", () => {
    expect(toSavedPlaceLabel({ chip: 'OTHER', customName: '   ' })).toBeNull();
  });

  it('customName이 공백 제거 후 30자면 라벨을, 31자면 null을 반환한다', () => {
    const thirty = '가'.repeat(30);

    expect(toSavedPlaceLabel({ chip: 'OTHER', customName: `  ${thirty}  ` })).toEqual({
      alias: thirty,
      category: 'OTHER',
    });
    expect(toSavedPlaceLabel({ chip: 'OTHER', customName: '가'.repeat(31) })).toBeNull();
  });
});
