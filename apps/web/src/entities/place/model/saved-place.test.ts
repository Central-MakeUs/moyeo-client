import { describe, expect, it } from 'vitest';

import { toSavedPlace } from './saved-place';

describe('toSavedPlace', () => {
  it('집 응답을 변환하면 같은 값의 SavedPlace를 반환한다', () => {
    const place = toSavedPlace({
      id: 1,
      alias: '집',
      category: 'HOME',
      type: 'ADDRESS',
      displayName: '성산로 128',
      address: '서울특별시 마포구 성산로 128',
      latitude: 37.56,
      longitude: 126.9,
    });

    expect(place).toEqual({
      id: 1,
      alias: '집',
      category: 'HOME',
      displayName: '성산로 128',
      address: '서울특별시 마포구 성산로 128',
      latitude: 37.56,
      longitude: 126.9,
    });
  });

  it('category가 없으면 OTHER가 된다', () => {
    const place = toSavedPlace({ id: 3, alias: '모여네 집', address: '서울 마포구 양화로 13' });

    expect(place.category).toBe('OTHER');
  });

  it('displayName·address가 없으면 빈 문자열, latitude·longitude가 없으면 undefined다', () => {
    const place = toSavedPlace({ id: 4, alias: '회사', category: 'WORK' });

    expect(place.displayName).toBe('');
    expect(place.address).toBe('');
    expect(place.latitude).toBeUndefined();
    expect(place.longitude).toBeUndefined();
  });
});
