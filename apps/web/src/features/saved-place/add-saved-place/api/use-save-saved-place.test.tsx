import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, delay, http } from 'msw';
import { setupServer } from 'msw/node';
import type * as React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { getMyPlacesQueryKey, type SavePlaceRequest } from '@/shared/api';

import { useSaveSavedPlace } from './use-save-saved-place';

const REQUEST: SavePlaceRequest = {
  alias: '집',
  category: 'HOME',
  type: 'STATION',
  displayName: '합정역 2호선',
  address: '서울 마포구 양화로 지하 55',
  latitude: 37.549,
  longitude: 126.913,
};

let postCount = 0;

const server = setupServer(
  http.post('*/api/me/places', async () => {
    postCount += 1;
    await delay(20);
    return HttpResponse.json({ id: 3 }, { status: 201 });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  postCount = 0;
});
afterAll(() => server.close());

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

function createQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

describe('useSaveSavedPlace', () => {
  it('저장이 성공하면 getMyPlacesQueryKey() 쿼리가 무효화되고 onSaved가 1회 호출된다', async () => {
    const queryClient = createQueryClient();
    queryClient.setQueryData(getMyPlacesQueryKey(), { places: [] });
    const onSaved = vi.fn();
    const { result } = renderHook(() => useSaveSavedPlace({ onSaved }), {
      wrapper: createWrapper(queryClient),
    });

    await act(() => result.current.save(REQUEST));

    expect(queryClient.getQueryState(getMyPlacesQueryKey())?.isInvalidated).toBe(true);
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it('첫 save가 끝나기 전에 save를 한 번 더 부르면 POST /api/me/places는 1회만 나간다', async () => {
    const onSaved = vi.fn();
    const { result } = renderHook(() => useSaveSavedPlace({ onSaved }), {
      wrapper: createWrapper(createQueryClient()),
    });

    await act(async () => {
      const first = result.current.save(REQUEST);
      const second = result.current.save(REQUEST);
      await Promise.all([first, second]);
    });

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(postCount).toBe(1);
  });
});
