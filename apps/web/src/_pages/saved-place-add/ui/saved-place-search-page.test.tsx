import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { useAddSavedPlaceStore } from '@/features/saved-place/add-saved-place';
import type { Result } from '@/shared/api';
import { StackScreenProvider } from '@/shared/lib/navigation';
import { renderWithQuery } from '@/shared/lib/render-with-query';
import { toast } from '@/shared/ui';

import { SavedPlaceSearchPage } from './saved-place-search-page';

const { push, back, replace } = vi.hoisted(() => ({
  push: vi.fn(),
  back: vi.fn(),
  replace: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, back, replace }),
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

let placesRequestCount = 0;

const server = setupServer(
  http.get('*/api/me/places', () => {
    placesRequestCount += 1;
    return HttpResponse.json({ places: [] });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
  replace.mockReset();
  placesRequestCount = 0;
  useAddSavedPlaceStore.setState({ selected: null });
  push.mockReset();
});

afterAll(() => server.close());

describe('SavedPlaceSearchPage', () => {
  it('합정역 검색 결과 합정역 2호선을 탭하면 selected가 그 결과가 되고 /mypage/departure/label로 push한다', async () => {
    renderWithQuery(<SavedPlaceSearchPage />);

    await userEvent.click(screen.getByRole('button', { name: '합정역 2호선' }));

    expect(useAddSavedPlaceStore.getState().selected).toBe(HAPJEONG);
    expect(push).toHaveBeenCalledWith('/mypage/departure/label');
  });

  it('이미 3개를 저장한 채 바로 들어오면 최대 개수 토스트가 뜨고 /mypage로 replace한다', async () => {
    server.use(
      http.get('*/api/me/places', () =>
        HttpResponse.json({ places: [{ id: 3 }, { id: 2 }, { id: 1 }] })
      )
    );
    const add = vi.spyOn(toast, 'add');

    renderWithQuery(<SavedPlaceSearchPage />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/mypage'));
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ description: '출발지는 최대 3개까지 저장할 수 있어요' })
    );
  });

  it('스택 아래에 깔려 있으면 3개가 되어도 토스트를 띄우거나 이동하지 않는다', async () => {
    // 이름 화면에서 3번째를 저장하면 아래에 살아 있는 이 화면도 목록 갱신을 받는다.
    server.use(
      http.get('*/api/me/places', () => {
        placesRequestCount += 1;
        return HttpResponse.json({ places: [{ id: 3 }, { id: 2 }, { id: 1 }] });
      })
    );
    const add = vi.spyOn(toast, 'add');

    renderWithQuery(
      <StackScreenProvider value={{ isInStack: true, isActive: false, hasEntered: true }}>
        <SavedPlaceSearchPage />
      </StackScreenProvider>
    );

    await waitFor(() => expect(placesRequestCount).toBe(1));
    expect(replace).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });

  it('저장 목록 조회가 500이면 막지 않고 검색 화면을 보여 준다', async () => {
    server.use(
      http.get('*/api/me/places', () => {
        placesRequestCount += 1;
        return new HttpResponse(null, { status: 500 });
      })
    );
    const add = vi.spyOn(toast, 'add');

    renderWithQuery(<SavedPlaceSearchPage />);

    // 조회하기도 전에 통과하면 "실패해도 막지 않는다"를 확인한 게 아니다.
    await waitFor(() => expect(placesRequestCount).toBe(1));
    expect(screen.getByRole('button', { name: '합정역 2호선' })).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });
});
