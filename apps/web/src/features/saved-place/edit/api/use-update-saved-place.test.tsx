import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { HttpResponse, delay, http } from 'msw';
import { setupServer } from 'msw/node';
import type * as React from 'react';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { getMyPlacesQueryKey, type SavedPlaceListResponse } from '@/shared/api';

import { useUpdateSavedPlace } from './use-update-saved-place';

const HOME = { id: 1, alias: '집', category: 'HOME' as const, address: '서울 마포구 성산로 128' };
const CUSTOM = {
  id: 3,
  alias: '모여네 집',
  category: 'OTHER' as const,
  address: '서울 마포구 양화로 45',
};

let patchCount = 0;

const server = setupServer(
  http.patch('*/api/me/places/:id', async () => {
    patchCount += 1;
    await delay(20);
    return HttpResponse.json({ ...CUSTOM, alias: '회사', category: 'WORK' });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  patchCount = 0;
});
afterAll(() => server.close());

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe('useUpdateSavedPlace', () => {
  it('성공하면 목록을 다시 조회하지 않아도 캐시의 id 3만 회사·WORK로 바뀐다', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getMyPlacesQueryKey(), { places: [CUSTOM, HOME] });
    const onSaved = vi.fn();
    const { result } = renderHook(() => useUpdateSavedPlace({ onSaved }), {
      wrapper: createWrapper(queryClient),
    });

    await act(() => result.current.update(3, { alias: '회사', category: 'WORK' }));

    // 목록을 보고 있는 화면이 없어 재조회는 일어나지 않는다. 바뀐 값은 캐시에서 온 것이다.
    expect(queryClient.getQueryData<SavedPlaceListResponse>(getMyPlacesQueryKey())).toEqual({
      places: [{ ...CUSTOM, alias: '회사', category: 'WORK' }, HOME],
    });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it('첫 update가 끝나기 전에 한 번 더 부르면 PATCH는 1회만 나간다', async () => {
    const onSaved = vi.fn();
    const { result } = renderHook(() => useUpdateSavedPlace({ onSaved }), {
      wrapper: createWrapper(new QueryClient()),
    });

    await act(async () => {
      const request = { alias: '회사', category: 'WORK' as const };
      await Promise.all([result.current.update(3, request), result.current.update(3, request)]);
    });

    expect(patchCount).toBe(1);
    expect(onSaved).toHaveBeenCalledTimes(1);
  });
});
