import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useAddSavedPlaceStore } from '@/features/saved-place/add-saved-place';
import type { Result } from '@/shared/api';

import { SavedPlaceSearchPage } from './saved-place-search-page';

const { push, back } = vi.hoisted(() => ({ push: vi.fn(), back: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, back, replace: vi.fn() }),
}));

const HAPJEONG: Result = {
  type: 'STATION',
  displayName: '합정역 2호선',
  address: '서울 마포구 양화로 지하 55',
  latitude: 37.549,
  longitude: 126.913,
};

// 검색 자체(디바운스·요청)는 PlaceSearchView 테스트가 본다. 여기서는 고른 뒤의 연결만 본다.
vi.mock('@/entities/place', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/entities/place')>()),
  PlaceSearchView: ({
    onSelect,
  }: {
    onSelect: (place: { name: string; address: string }, result: Result) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onSelect({ name: '합정역 2호선', address: '서울 마포구 양화로 지하 55' }, HAPJEONG)
      }
    >
      합정역 2호선
    </button>
  ),
}));

afterEach(() => {
  useAddSavedPlaceStore.setState({ selected: null });
  push.mockReset();
});

describe('SavedPlaceSearchPage', () => {
  it('합정역 검색 결과 합정역 2호선을 탭하면 selected가 그 결과가 되고 /mypage/departure/label로 push한다', async () => {
    render(<SavedPlaceSearchPage />);

    await userEvent.click(screen.getByRole('button', { name: '합정역 2호선' }));

    expect(useAddSavedPlaceStore.getState().selected).toBe(HAPJEONG);
    expect(push).toHaveBeenCalledWith('/mypage/departure/label');
  });
});
