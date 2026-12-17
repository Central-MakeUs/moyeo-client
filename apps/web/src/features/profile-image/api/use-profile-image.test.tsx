import type * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useProfileImage } from './use-profile-image';

const server = setupServer(
  http.get(
    '*/api/users/me/profile-image',
    () =>
      new HttpResponse(new Uint8Array([1, 2, 3]).buffer, {
        headers: { 'Content-Type': 'image/jpeg' },
      })
  )
);

const createObjectURL = vi.fn();
const revokeObjectURL = vi.fn();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  vi.clearAllMocks();
  createObjectURL.mockReturnValue('blob:profile');
  // jsdom에는 object URL이 없다.
  Object.assign(URL, { createObjectURL, revokeObjectURL });
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: React.PropsWithChildren) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe('useProfileImage', () => {
  it('사진을 보여주다 화면을 벗어나면 만든 임시 주소를 해제한다', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result, unmount } = renderHook(() => useProfileImage(), {
      wrapper: createWrapper(queryClient),
    });

    await waitFor(() => expect(result.current.imageUrl).toBe('blob:profile'));
    expect(revokeObjectURL).not.toHaveBeenCalled();

    unmount();

    expect(revokeObjectURL).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:profile');
  });
});
