import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, delay, http } from 'msw';
import { setupServer } from 'msw/node';
import type * as React from 'react';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useDeleteSavedPlace } from './use-delete-saved-place';

let deleteCount = 0;

const server = setupServer(
  http.delete('*/api/me/places/:id', async () => {
    deleteCount += 1;
    await delay(20);
    return new HttpResponse(null, { status: 204 });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  deleteCount = 0;
});
afterAll(() => server.close());

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe('useDeleteSavedPlace', () => {
  it('첫 deletePlace가 끝나기 전에 한 번 더 부르면 DELETE /api/me/places/1은 1회만 나간다', async () => {
    const onSettled = vi.fn();
    const { result } = renderHook(() => useDeleteSavedPlace({ onSettled }), {
      wrapper: createWrapper(new QueryClient()),
    });

    await act(async () => {
      await Promise.all([result.current.deletePlace(1), result.current.deletePlace(1)]);
    });

    await waitFor(() => expect(onSettled).toHaveBeenCalledTimes(1));
    expect(deleteCount).toBe(1);
  });
});
