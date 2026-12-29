import { describe, expect, it } from 'vitest';

import type { SavedPlace } from './saved-place';
import { toDepartureDraft } from './to-departure-draft';

const HOME: SavedPlace = {
  id: 1,
  alias: '집',
  category: 'HOME',
  displayName: '성산로 128',
  address: '서울특별시 마포구 성산로 128',
  latitude: 37.56,
  longitude: 126.9,
};

describe('toDepartureDraft', () => {
  it('별칭 집, 장소 이름 성산로 128이면 name은 성산로 128이고 주소와 좌표를 그대로 옮긴다', () => {
    expect(toDepartureDraft(HOME)).toEqual({
      name: '성산로 128',
      address: '서울특별시 마포구 성산로 128',
      latitude: 37.56,
      longitude: 126.9,
    });
  });

  it('displayName이 빈 문자열이면 name은 주소다', () => {
    expect(toDepartureDraft({ ...HOME, displayName: '' }).name).toBe(
      '서울특별시 마포구 성산로 128'
    );
  });
});
