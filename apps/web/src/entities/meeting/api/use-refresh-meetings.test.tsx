import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { useMeetingsQuery } from '../model/use-meetings-query';
import { useRefreshMeetings, useRefreshMeetingView } from './use-refresh-meetings';

vi.hoisted(() => {
  vi.stubEnv('NEXT_PUBLIC_API_PROXY_PATH', '/backend-api');
});

const server = setupServer(
  http.get('*/api/meetings/me', () =>
    HttpResponse.json({ planningMeetings: [{ meetingId: 1, name: '데모데이' }] })
  )
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  onlineManager.setOnline(true);
});
afterAll(() => {
  server.close();
  vi.unstubAllEnvs();
});

function renderWithClient<T>(useHook: () => T) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { result } = renderHook(useHook, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
  return { result, queryClient };
}

describe('useRefreshMeetings', () => {
  function useMeetingsWithRefresh() {
    return { meetings: useMeetingsQuery(), refresh: useRefreshMeetings() };
  }

  it('서버가 실패하면 거부하고, 보여 주던 목록은 오류로 바꾸지 않는다', async () => {
    const { result } = renderWithClient(useMeetingsWithRefresh);
    await waitFor(() => expect(result.current.meetings.data.inProgress).toHaveLength(1));
    server.use(http.get('*/api/meetings/me', () => new HttpResponse(null, { status: 500 })));

    await act(() => expect(result.current.refresh()).rejects.toThrow());

    expect(result.current.meetings.isError).toBe(false);
    expect(result.current.meetings.data.inProgress).toHaveLength(1);
  });

  it('오프라인이면 연결을 기다리지 않고 바로 거부한다', async () => {
    const { result } = renderWithClient(useMeetingsWithRefresh);
    await waitFor(() => expect(result.current.meetings.isLoading).toBe(false));
    onlineManager.setOnline(false);

    await expect(result.current.refresh()).rejects.toThrow();
  });
});

describe('useRefreshMeetingView', () => {
  it('이 약속의 현황 조회만 다시 읽게 한다', async () => {
    const { result, queryClient } = renderWithClient(() => useRefreshMeetingView('ABC'));
    const refreshedPaths = [
      '/api/meetings/invitations/ABC/view',
      '/api/meetings/invitations/ABC/view/places',
    ];
    const otherPaths = ['/api/meetings/invitations/ABCD/view', '/api/meetings/me'];
    [...refreshedPaths, ...otherPaths].forEach((path) => queryClient.setQueryData([path], {}));

    await result.current();

    const isInvalidated = (path: string) => queryClient.getQueryState([path])?.isInvalidated;
    expect(refreshedPaths.map(isInvalidated)).toEqual([true, true]);
    expect(otherPaths.map(isInvalidated)).toEqual([false, false]);
  });
});
