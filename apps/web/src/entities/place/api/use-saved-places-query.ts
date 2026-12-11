'use client';

import { useMyPlaces, type SavedPlaceListResponse } from '@/shared/api';

import { toSavedPlace, type SavedPlace } from '../model/saved-place';

export interface UseSavedPlacesQueryResult {
  /** 서버 순서(최신순) 그대로. 로딩·오류 중에는 []. */
  places: SavedPlace[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

const EMPTY_PLACES: SavedPlace[] = [];

function toSavedPlaces(response: SavedPlaceListResponse): SavedPlace[] {
  return (response.places ?? []).map(toSavedPlace);
}

/** enabled는 게스트일 때 요청을 막는 데 쓴다(#307). 기본 true. */
export function useSavedPlacesQuery({
  enabled = true,
}: { enabled?: boolean } = {}): UseSavedPlacesQueryResult {
  const query = useMyPlaces({ query: { enabled, select: toSavedPlaces } });

  return {
    places: query.data ?? EMPTY_PLACES,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: () => void query.refetch(),
  };
}
