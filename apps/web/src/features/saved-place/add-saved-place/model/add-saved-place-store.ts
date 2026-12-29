import { create } from 'zustand';

import type { Result } from '@/shared/api';

interface AddSavedPlaceState {
  /** 출발지 검색에서 고른 결과. 이름 화면이 이걸로 저장 요청을 만든다. */
  selected: Result | null;
  select: (result: Result) => void;
  reset: () => void;
}

/**
 * 검색 화면과 이름 화면 사이에서 고른 결과를 넘긴다.
 * 새로고침하면 비지만 그때는 이름 화면이 마이페이지로 돌려보내므로 persist하지 않는다.
 */
export const useAddSavedPlaceStore = create<AddSavedPlaceState>((set) => ({
  selected: null,
  select: (selected) => set({ selected }),
  reset: () => set({ selected: null }),
}));
