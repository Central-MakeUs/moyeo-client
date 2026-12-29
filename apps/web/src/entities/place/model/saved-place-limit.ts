/** 회원 한 명이 저장할 수 있는 출발지 수. */
export const MAX_SAVED_PLACES = 3;

/** ⚠️ 기획 확인 필요 문구 (#312). */
export const SAVED_PLACE_LIMIT_MESSAGE = '출발지는 최대 3개까지 저장할 수 있어요';

export function hasReachedSavedPlaceLimit(count: number): boolean {
  return count >= MAX_SAVED_PLACES;
}
