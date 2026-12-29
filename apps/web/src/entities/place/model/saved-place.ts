import type { SavedPlaceResponse } from '@/shared/api';

export type SavedPlaceCategory = 'HOME' | 'WORK' | 'OTHER';

/** 회원이 저장한 출발지. 화면에 필요한 필드만 둔다. */
export interface SavedPlace {
  id: number;
  alias: string;
  /** 응답에 없으면 'OTHER'. */
  category: SavedPlaceCategory;
  displayName: string;
  address: string;
  latitude?: number;
  longitude?: number;
}

/**
 * 응답의 optional 필드를 화면이 다시 풀어보지 않도록 정규화한다.
 * 용도를 생략하고 저장할 수 있어(서버 기본 OTHER) 없으면 OTHER로 본다.
 */
export function toSavedPlace(response: SavedPlaceResponse): SavedPlace {
  return {
    id: response.id ?? 0,
    alias: response.alias ?? '',
    category: response.category ?? 'OTHER',
    displayName: response.displayName ?? '',
    address: response.address ?? '',
    latitude: response.latitude ?? undefined,
    longitude: response.longitude ?? undefined,
  };
}
