import type * as React from 'react';

import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useRefetchOnReturn } from './use-refetch-on-return';

function renderScreen(staleTime: number) {
  const queryClient = new QueryClient();
  const fetchMeetings = vi.fn(() => Promise.resolve('약속 목록'));
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const view = renderHook(
    ({ isActive }) => {
      useRefetchOnReturn(isActive);
      return useQuery({ queryKey: ['meetings'], queryFn: fetchMeetings, staleTime });
    },
    { wrapper, initialProps: { isActive: true } }
  );

  return { ...view, fetchMeetings };
}

describe('useRefetchOnReturn', () => {
  it('다른 화면에 갔다가 돌아오면 오래된 조회를 한 번 다시 읽는다', async () => {
    const { result, rerender, fetchMeetings } = renderScreen(0);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    rerender({ isActive: false });
    expect(fetchMeetings).toHaveBeenCalledTimes(1);

    rerender({ isActive: true });
    await waitFor(() => expect(fetchMeetings).toHaveBeenCalledTimes(2));
  });

  it('돌아와도 아직 오래되지 않은 조회는 다시 읽지 않는다', async () => {
    const { result, rerender, fetchMeetings } = renderScreen(60_000);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    rerender({ isActive: false });
    rerender({ isActive: true });

    expect(fetchMeetings).toHaveBeenCalledTimes(1);
  });
});
