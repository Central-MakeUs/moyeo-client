import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithQuery } from '@/shared/lib/render-with-query';
import { runBackHandlers } from '@/shared/lib/back-handler';
import { toast } from '@/shared/ui';

import { EditMeetingInfoPage } from './edit-meeting-info-page';

const { back, replace, useMeetingViewerRole, updateMeetingInfo } = vi.hoisted(() => ({
  back: vi.fn(),
  replace: vi.fn(),
  useMeetingViewerRole: vi.fn(),
  updateMeetingInfo: vi.fn(),
}));

vi.mock('next/navigation', () => {
  const router = { back, replace };
  return {
    useRouter: () => router,
    useSearchParams: () => new URLSearchParams('code=ABC123'),
  };
});

vi.mock('@/widgets/meeting-overview-top-bar', () => ({ useMeetingViewerRole }));

/** jsdom은 multipart 본문을 보존하지 못한다. 본문 조립은 `update-meeting.test.ts`가 본다. */
vi.mock('@/shared/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/api')>()),
  updateMeetingInfo,
}));

const MEETING = {
  meetingId: 7,
  name: '데모데이에 모여',
  description: '부산 BEXCO에서 열리는 데모데이',
  coverImageUrl: '/api/meetings/7/cover-image',
  maxParticipants: 5,
  participantCount: 3,
  planningType: 'SCHEDULE_ONLY',
  meetingConfirmed: false,
};

let meeting: typeof MEETING;

const server = setupServer(
  http.get('*/api/meetings/invitations/:inviteCode/view', () => HttpResponse.json(meeting))
);

function httpError(status: number, code: string): AxiosError {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError('failed', undefined, config, undefined, {
    status,
    statusText: '',
    headers: {},
    config,
    data: { code },
  });
}

async function renderPage() {
  const user = userEvent.setup();
  renderWithQuery(<EditMeetingInfoPage />);
  const nameInput = await screen.findByLabelText('약속 이름');

  return { user, nameInput };
}

const saveButton = () => screen.getByRole('button', { name: '저장' });
const countButton = () => screen.getByRole('button', { name: /참여 인원수/ });

describe('EditMeetingInfoPage', () => {
  beforeAll(() => {
    server.listen({ onUnhandledRequest: 'error' });
    // 현황에서 눌러 들어온 상태. 되감을 기록이 있어야 back으로 닫는다.
    window.history.pushState(null, '', '/meetings/edit/info?code=ABC123');
  });

  beforeEach(() => {
    vi.clearAllMocks();
    meeting = { ...MEETING };
    useMeetingViewerRole.mockReturnValue('host');
    updateMeetingInfo.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    server.resetHandlers();
  });

  afterAll(() => server.close());

  it('저장된 이름·설명·인원·커버사진이 채워져 있고 저장이 비활성이다', async () => {
    const { nameInput } = await renderPage();

    expect(nameInput).toHaveValue('데모데이에 모여');
    expect(screen.getByLabelText(/약속 설명/)).toHaveValue('부산 BEXCO에서 열리는 데모데이');
    expect(countButton()).toHaveTextContent('5명');
    expect(screen.getByAltText('선택한 커버 사진')).toHaveAttribute(
      'src',
      expect.stringContaining('/api/meetings/7/cover-image')
    );
    expect(saveButton()).toBeDisabled();
  });

  it('이름만 바꿔 저장하면 이름과 KEEP만 보내고 안내한 뒤 현황으로 돌아간다', async () => {
    const add = vi.spyOn(toast, 'add');
    const { user, nameInput } = await renderPage();

    await user.type(nameInput, '요');
    await user.click(saveButton());

    await waitFor(() => expect(back).toHaveBeenCalledOnce());
    expect(updateMeetingInfo.mock.calls[0]?.slice(0, 2)).toEqual([
      7,
      { name: '데모데이에 모여요', coverAction: 'KEEP' },
    ]);
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ description: '약속 정보가 수정되었어요' })
    );
  });

  it('참여 인원을 6명으로 골라 저장하면 6을 보낸다', async () => {
    const { user } = await renderPage();

    await user.click(countButton());
    await screen.findByText('참여 인원 선택');
    await user.click(screen.getByText('6명'));
    await user.click(screen.getByRole('button', { name: '선택' }));
    await waitFor(() => expect(saveButton()).toBeEnabled());
    await user.click(saveButton());

    await waitFor(() => expect(updateMeetingInfo).toHaveBeenCalledOnce());
    expect(updateMeetingInfo.mock.calls[0]?.[1]).toEqual({
      maxParticipants: 6,
      coverAction: 'KEEP',
    });
  });

  it('바꿨다가 원래 값으로 되돌리면 저장이 다시 비활성이 된다', async () => {
    const { user, nameInput } = await renderPage();

    await user.type(nameInput, '요');
    expect(saveButton()).toBeEnabled();
    await user.type(nameInput, '{Backspace}');

    expect(saveButton()).toBeDisabled();
  });

  it.each([
    ['이름이 공백뿐이면', '약속 이름', '   '],
    ['이름이 16자면', '약속 이름', 'ㄱ'.repeat(16)],
  ])('%s 저장할 수 없다', async (_case, label, text) => {
    const { user } = await renderPage();
    const input = screen.getByLabelText(label);

    await user.clear(input);
    await user.type(input, text);

    expect(saveButton()).toBeDisabled();
  });

  it('설명은 50자까지만 입력된다', async () => {
    const { user } = await renderPage();
    const input = screen.getByLabelText(/약속 설명/);

    await user.clear(input);
    await user.type(input, 'ㄱ'.repeat(51));

    expect(input).toHaveValue('ㄱ'.repeat(50));
  });

  it('정원이 찼어도 확정 전이면 현재 참여 인원부터 고를 수 있다', async () => {
    meeting = { ...MEETING, participantCount: 5 };
    const { user } = await renderPage();

    await user.click(countButton());
    await screen.findByText('참여 인원 선택');

    expect(screen.queryByText('4명')).not.toBeInTheDocument();
    expect(screen.getByText('6명')).toBeInTheDocument();
  });

  it('저장 중에 두 번 눌러도 한 번만 보낸다', async () => {
    updateMeetingInfo.mockReturnValue(new Promise(() => {}));
    const { user, nameInput } = await renderPage();
    await user.type(nameInput, '요');

    await user.dblClick(saveButton());

    expect(updateMeetingInfo).toHaveBeenCalledOnce();
  });

  it('바꾼 것이 없으면 뒤로가기가 확인 없이 현황으로 간다', async () => {
    const { user } = await renderPage();

    await user.click(screen.getByRole('button', { name: '뒤로가기' }));

    expect(back).toHaveBeenCalledOnce();
    expect(screen.queryByText('수정을 그만둘까요?')).not.toBeInTheDocument();
  });

  it('바꾼 것이 있으면 확인을 띄우고, 계속 수정을 누르면 입력이 남는다', async () => {
    const { user, nameInput } = await renderPage();
    await user.type(nameInput, '요');

    await user.click(screen.getByRole('button', { name: '뒤로가기' }));
    expect(await screen.findByText('수정을 그만둘까요?')).toBeInTheDocument();
    expect(screen.getByText('지금 나가면 변경한 내용이 저장되지 않아요')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '계속 수정' }));

    await waitFor(() => expect(screen.queryByText('수정을 그만둘까요?')).not.toBeInTheDocument());
    expect(back).not.toHaveBeenCalled();
    expect(screen.getByLabelText('약속 이름')).toHaveValue('데모데이에 모여요');
  });

  it('확인에서 나가기를 누르면 저장하지 않고 현황으로 간다', async () => {
    const { user, nameInput } = await renderPage();
    await user.type(nameInput, '요');

    await user.click(screen.getByRole('button', { name: '뒤로가기' }));
    await user.click(await screen.findByRole('button', { name: '나가기' }));

    expect(back).toHaveBeenCalledOnce();
    expect(updateMeetingInfo).not.toHaveBeenCalled();
  });

  it('앱 뒤로가기도 바꾼 것이 있으면 같은 확인을 띄운다', async () => {
    const { user, nameInput } = await renderPage();
    await user.type(nameInput, '요');

    let isHandled = false;
    act(() => {
      isHandled = runBackHandlers();
    });

    expect(isHandled).toBe(true);
    expect(await screen.findByText('수정을 그만둘까요?')).toBeInTheDocument();
  });

  it('저장이 500이면 안내하고 입력한 내용이 남는다', async () => {
    updateMeetingInfo.mockRejectedValue(httpError(500, 'COMMON_INTERNAL_SERVER_ERROR'));
    const add = vi.spyOn(toast, 'add');
    const { user, nameInput } = await renderPage();
    await user.type(nameInput, '요');

    await user.click(saveButton());

    await waitFor(() =>
      expect(add).toHaveBeenCalledWith(
        expect.objectContaining({
          description: '약속 정보를 수정하지 못했어요. 잠시 후 다시 시도해주세요',
        })
      )
    );
    expect(nameInput).toHaveValue('데모데이에 모여요');
    expect(back).not.toHaveBeenCalled();
  });

  it('고른 인원보다 참여자가 많아졌으면(409) 안내하고 인원을 저장된 값으로 되돌린다', async () => {
    const add = vi.spyOn(toast, 'add');
    updateMeetingInfo.mockImplementation(() => {
      meeting = { ...MEETING, participantCount: 5 };
      return Promise.reject(httpError(409, 'MEETING_CAPACITY_BELOW_PARTICIPANT_COUNT'));
    });
    const { user } = await renderPage();
    await user.click(countButton());
    await screen.findByText('참여 인원 선택');
    await user.click(screen.getByText('4명'));
    await user.click(screen.getByRole('button', { name: '선택' }));
    await waitFor(() => expect(saveButton()).toBeEnabled());

    await user.click(saveButton());

    await waitFor(() => expect(countButton()).toHaveTextContent('5명'));
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ description: '지금은 참여 인원을 변경할 수 없어요' })
    );
    expect(back).not.toHaveBeenCalled();
  });

  it('조회에 실패하면 불러오지 못했다고 알린다', async () => {
    server.use(
      http.get('*/api/meetings/invitations/:inviteCode/view', () =>
        HttpResponse.json(null, { status: 500 })
      )
    );
    renderWithQuery(<EditMeetingInfoPage />);

    expect(await screen.findByText('약속 정보를 불러오지 못했어요')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '저장' })).not.toBeInTheDocument();
  });

  it('최종 확정된 약속이면 현황으로 보낸다', async () => {
    meeting = { ...MEETING, meetingConfirmed: true };
    renderWithQuery(<EditMeetingInfoPage />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/meetings?code=ABC123'));
    expect(screen.queryByLabelText('약속 이름')).not.toBeInTheDocument();
  });

  it('주최자가 아니면 현황으로 보낸다', async () => {
    useMeetingViewerRole.mockReturnValue('member');
    renderWithQuery(<EditMeetingInfoPage />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/meetings?code=ABC123'));
    expect(screen.queryByLabelText('약속 이름')).not.toBeInTheDocument();
  });
});
