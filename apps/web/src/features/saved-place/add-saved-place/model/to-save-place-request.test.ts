import { describe, expect, it } from 'vitest';

import type { Result } from '@/shared/api';

import { toSavePlaceRequest } from './to-save-place-request';

const RESULT: Result = {
  type: 'PLACE',
  displayName: '강남파이낸스센터',
  address: '서울 강남구 테헤란로 152',
  roadAddress: '서울 강남구 테헤란로 152',
  jibunAddress: '서울 강남구 역삼동 737',
  latitude: 37.500028,
  longitude: 127.036502,
};

describe('toSavePlaceRequest', () => {
  it('검색 결과와 회사 라벨을 넘기면 결과 필드를 그대로 복사하고 alias·category를 더한 요청을 반환한다', () => {
    expect(toSavePlaceRequest(RESULT, { alias: '회사', category: 'WORK' })).toEqual({
      ...RESULT,
      alias: '회사',
      category: 'WORK',
    });
  });

  it('검색 결과에 roadAddress·jibunAddress가 없으면 요청의 두 필드는 null이다', () => {
    const withoutAddresses: Result = { ...RESULT, roadAddress: undefined, jibunAddress: undefined };

    const request = toSavePlaceRequest(withoutAddresses, { alias: '집', category: 'HOME' });

    expect(request.roadAddress).toBeNull();
    expect(request.jibunAddress).toBeNull();
  });

  it('검색 결과에 latitude가 없으면 에러를 던진다', () => {
    const withoutLatitude: Result = { ...RESULT, latitude: undefined };

    expect(() => toSavePlaceRequest(withoutLatitude, { alias: '집', category: 'HOME' })).toThrow(
      /좌표/
    );
  });
});
