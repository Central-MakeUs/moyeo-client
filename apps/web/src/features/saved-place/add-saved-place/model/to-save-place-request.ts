import type { Result, SavePlaceRequest } from '@/shared/api';

import type { SavedPlaceLabel } from './saved-place-label';

/**
 * 검색 결과를 저장 요청으로 바꾼다. 서버는 검색 응답 필드를 그대로 받기를 원한다.
 * 검색 결과에 type·latitude·longitude가 없으면 "좌표"를 포함한 메시지로 throw — 호출부가 저장 실패로 처리한다.
 */
export function toSavePlaceRequest(result: Result, label: SavedPlaceLabel): SavePlaceRequest {
  const { type, latitude, longitude } = result;

  if (type === undefined || latitude === undefined || longitude === undefined) {
    throw new Error('검색 결과에 유형이나 좌표가 없어 저장 요청을 만들 수 없다');
  }

  return {
    alias: label.alias,
    category: label.category,
    type,
    displayName: result.displayName ?? '',
    address: result.address ?? '',
    roadAddress: result.roadAddress ?? null,
    jibunAddress: result.jibunAddress ?? null,
    latitude,
    longitude,
  };
}
