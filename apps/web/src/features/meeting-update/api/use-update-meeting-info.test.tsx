import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getGetInvitationQueryKey,
  getGetMeetingViewQueryKey,
  getGetMyMeetingsQueryKey,
} from '@/shared/api';

import { useUpdateMeetingInfo } from './use-update-meeting-info';

const { updateMeetingInfo } = vi.hoisted(() => ({ updateMeetingInfo: vi.fn() }));
vi.mock('@/shared/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/api')>()),
  updateMeetingInfo,
}));

const SAVED = { name: '데모데이에 모여', description: '', maxParticipants: 5, coverImage: null };

describe('useUpdateMeetingInfo', () => {
  beforeEach(() => {
    updateMeetingInfo.mockReset().mockResolvedValue(undefined);
  });

  it('저장하면 현황·초대·홈 목록을 다시 읽고 onSaved를 부른다', async () => {
    const queryClient = new QueryClient();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const onSaved = vi.fn();
    const { result } = renderHook(
      () => useUpdateMeetingInfo({ meetingId: 7, inviteCode: 'ABC123', onSaved }),
      {
        wrapper: ({ children }) => (
          <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        ),
      }
    );

    await act(() => result.current.save(SAVED, { ...SAVED, name: '데모데이에 모여요' }));

    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([
        getGetMeetingViewQueryKey('ABC123'),
        getGetInvitationQueryKey('ABC123'),
        getGetMyMeetingsQueryKey(),
      ])
    );
    expect(onSaved).toHaveBeenCalledOnce();
  });
});
