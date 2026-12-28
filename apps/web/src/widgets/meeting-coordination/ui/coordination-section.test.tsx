import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CoordinationSection } from './coordination-section';

vi.mock('./schedule-candidates-section', () => ({
  ScheduleCandidatesSection: () => <div>일정조율스텁</div>,
}));
vi.mock('./place-recommendations-section', () => ({
  PlaceRecommendationsSection: () => <div>위치조율스텁</div>,
}));
vi.mock('./participant-departures-section', () => ({
  ParticipantDeparturesSection: () => <div>참여자출발위치스텁</div>,
}));

// 확정 여부와 확정된 값은 모임 현황 조회에서 온다.
const { meetingViewData } = vi.hoisted(() => ({
  meetingViewData: { current: {} as Record<string, unknown> },
}));
vi.mock('@/shared/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/api')>()),
  useGetMeetingView: () => ({ data: meetingViewData.current }),
}));

// 응답 수정 버튼이 라우터로 수정 화면에 보낸다. 이동 자체는 이 화면의 검증 대상이 아니다.
// 탭은 URL에 담긴다. 주소를 바꾸는 대신 어떤 탭을 골랐는지만 기록해 둔다.
const { replaceMock, tabParam } = vi.hoisted(() => ({
  replaceMock: vi.fn(),
  tabParam: { current: '' },
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: replaceMock }),
  useSearchParams: () => new URLSearchParams(tabParam.current),
}));

// 참여자 판별은 세션·현황 조회에 의존한다. 규칙은 훅 자체의 테스트가 검증한다.
vi.mock('../model/use-viewer-participation', () => ({ useIsViewerParticipant: () => true }));

// 탭 데이터를 미리 받는 조회. 어떤 약속에서 켜지는지만 본다.
const { preloadTabsMock } = vi.hoisted(() => ({ preloadTabsMock: vi.fn() }));
vi.mock('../model/use-preload-coordination-tabs', () => ({
  usePreloadCoordinationTabs: preloadTabsMock,
}));

describe('CoordinationSection', () => {
  beforeEach(() => {
    meetingViewData.current = {};
    tabParam.current = '';
    replaceMock.mockClear();
    preloadTabsMock.mockClear();
  });

  it('탭이 있는 약속에서만 두 탭의 데이터를 미리 받는다', () => {
    const { rerender } = render(
      <CoordinationSection inviteCode="29NRVBGXGP" planningType="SCHEDULE_AND_PLACE" capacity={4} />
    );
    expect(preloadTabsMock).toHaveBeenLastCalledWith('29NRVBGXGP');

    rerender(
      <CoordinationSection inviteCode="29NRVBGXGP" planningType="SCHEDULE_ONLY" capacity={4} />
    );
    expect(preloadTabsMock).toHaveBeenLastCalledWith('');
  });

  it('URL에 tab=place가 있으면 위치 탭으로 열린다 — 응답 수정을 다녀와도 보던 탭이 유지된다', () => {
    tabParam.current = 'code=29NRVBGXGP&tab=place';

    render(
      <CoordinationSection inviteCode="29NRVBGXGP" planningType="SCHEDULE_AND_PLACE" capacity={4} />
    );

    expect(screen.getByText('위치조율스텁')).toBeInTheDocument();
    expect(screen.queryByText('일정조율스텁')).not.toBeInTheDocument();
  });

  it('탭을 바꾸면 기록을 쌓지 않고 URL만 갈아끼운다', async () => {
    const user = userEvent.setup();
    tabParam.current = 'code=29NRVBGXGP';

    render(
      <CoordinationSection inviteCode="29NRVBGXGP" planningType="SCHEDULE_AND_PLACE" capacity={4} />
    );
    await user.click(screen.getByRole('tab', { name: '위치 조율 현황' }));

    expect(replaceMock).toHaveBeenCalledWith('/meetings?code=29NRVBGXGP&tab=place');
  });

  it('일정이 확정되면 일정 탭에 확정 카드를 보여준다', () => {
    meetingViewData.current = {
      confirmedScheduleDate: '2026-07-18',
      confirmedStartTime: '14:00:00',
      confirmedEndTime: '18:00:00',
    };

    render(
      <CoordinationSection inviteCode="29NRVBGXGP" planningType="SCHEDULE_AND_PLACE" capacity={4} />
    );

    expect(screen.getByText('일정이 확정되었어요!')).toBeInTheDocument();
    expect(screen.getByText('7/18 (토) 14:00~18:00')).toBeInTheDocument();
  });

  it('위치가 확정되면 위치 탭에 확정 카드를 보여준다', async () => {
    const user = userEvent.setup();
    meetingViewData.current = { confirmedPlaceName: '합정역' };

    render(
      <CoordinationSection inviteCode="29NRVBGXGP" planningType="SCHEDULE_AND_PLACE" capacity={4} />
    );
    await user.click(screen.getByRole('tab', { name: '위치 조율 현황' }));

    expect(screen.getByText('위치가 확정되었어요!')).toBeInTheDocument();
    expect(screen.getByText('합정역')).toBeInTheDocument();
  });

  it('위치가 확정되면 위치 탭의 응답 수정 버튼이 비활성화된다', async () => {
    const user = userEvent.setup();
    meetingViewData.current = { confirmedPlaceName: '합정역' };

    render(
      <CoordinationSection inviteCode="29NRVBGXGP" planningType="SCHEDULE_AND_PLACE" capacity={4} />
    );
    await user.click(screen.getByRole('tab', { name: '위치 조율 현황' }));

    expect(screen.getByRole('button', { name: '내 응답 수정하기' })).toBeDisabled();
  });

  it('확정 전에는 응답 수정 버튼을 누를 수 있다', async () => {
    const user = userEvent.setup();

    render(
      <CoordinationSection inviteCode="29NRVBGXGP" planningType="SCHEDULE_AND_PLACE" capacity={4} />
    );
    await user.click(screen.getByRole('tab', { name: '위치 조율 현황' }));

    expect(screen.getByRole('button', { name: '내 응답 수정하기' })).toBeEnabled();
  });

  it('확정 전에는 확정 카드가 없다', () => {
    render(
      <CoordinationSection inviteCode="29NRVBGXGP" planningType="SCHEDULE_AND_PLACE" capacity={4} />
    );

    expect(screen.queryByText('일정이 확정되었어요!')).not.toBeInTheDocument();
  });

  it('SCHEDULE_AND_PLACE면 탭이 표시되고, 기본값은 "일정 조율 현황"이며 "위치 조율 현황"을 누르면 전환된다', async () => {
    const user = userEvent.setup();
    render(
      <CoordinationSection inviteCode="29NRVBGXGP" planningType="SCHEDULE_AND_PLACE" capacity={4} />
    );

    expect(screen.getByRole('tab', { name: '일정 조율 현황' })).toBeInTheDocument();
    expect(screen.getByText('일정조율스텁')).toBeInTheDocument();
    expect(screen.queryByText('위치조율스텁')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: '위치 조율 현황' }));

    expect(screen.getByText('위치조율스텁')).toBeInTheDocument();
    expect(screen.getByText('참여자출발위치스텁')).toBeInTheDocument();
    expect(screen.queryByText('일정조율스텁')).not.toBeInTheDocument();
  });

  it('SCHEDULE_ONLY면 탭 없이 일정 조율 목록만 표시된다', () => {
    render(
      <CoordinationSection inviteCode="29NRVBGXGP" planningType="SCHEDULE_ONLY" capacity={4} />
    );

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.getByText('일정조율스텁')).toBeInTheDocument();
    expect(screen.queryByText('위치조율스텁')).not.toBeInTheDocument();
  });

  it('PLACE_ONLY면 탭 없이 위치 조율 후보·참여자 출발 위치 목록을 표시한다', () => {
    render(<CoordinationSection inviteCode="29NRVBGXGP" planningType="PLACE_ONLY" capacity={4} />);

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.getByText('위치조율스텁')).toBeInTheDocument();
    expect(screen.getByText('참여자출발위치스텁')).toBeInTheDocument();
    expect(screen.queryByText('일정조율스텁')).not.toBeInTheDocument();
  });
});
