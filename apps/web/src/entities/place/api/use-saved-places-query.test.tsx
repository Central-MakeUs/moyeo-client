import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import type * as React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { useSavedPlacesQuery } from './use-saved-places-query';

const PLACES = [
  { id: 2, alias: '회사', category: 'WORK', address: '서울특별시 강남구 테헤란로 341' },
  { id: 1, alias: '집', category: 'HOME', address: '서울특별시 마포구 성산로 128' },
];

let requestCount = 0;

const server = setupServer(
  http.get('*/api/me/places', () => {
    requestCount += 1;
    return HttpResponse.json({ places: PLACES });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  requestCount = 0;
});
afterAll(() => server.close());

function wrapper({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('useSavedPlacesQuery', () => {
  it('응답이 회사, 집 순이면 places가 같은 순서의 2개이고 isError가 false다', async () => {
    const { result } = renderHook(() => useSavedPlacesQuery(), { wrapper });

    await waitFor(() => expect(result.current.places).toHaveLength(2));

    expect(result.current.places.map((place) => place.alias)).toEqual(['회사', '집']);
    expect(result.current.isError).toBe(false);
  });

  it('enabled가 false면 GET /api/me/places를 요청하지 않고 places는 []다', async () => {
    const { result } = renderHook(() => useSavedPlacesQuery({ enabled: false }), { wrapper });

    // 요청이 나갈 기회를 한 번 준 뒤 확인한다.
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(requestCount).toBe(0);
    expect(result.current.places).toEqual([]);
  });

  it('응답이 500이면 isError가 true이고 places는 []다', async () => {
    server.use(http.get('*/api/me/places', () => new HttpResponse(null, { status: 500 })));

    const { result } = renderHook(() => useSavedPlacesQuery(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.places).toEqual([]);
  });
});
