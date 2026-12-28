import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, type RenderResult } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

import { useCreateMeetingDraft } from '@/features/meeting/create-meeting';
import { renderWithQuery } from '@/shared/lib/render-with-query';

import { CreateMeetingPage } from './create-meeting-page';

/** 마지막 스텝은 이동이 아니라 제출이라 생성 API가 필요하다. */
const server = setupServer(
  http.post('*/api/meetings', () =>
    HttpResponse.json({
      meetingId: 42,
      inviteCode: '5UKSN9MC2M',
      invitePath: '/meetings/invitations/5UKSN9MC2M',
    })
  )
);

beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }));
afterAll(() => server.close());

const { push, replace, stepParams } = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  stepParams: { current: '' },
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace }),
  useSearchParams: () => new URLSearchParams(stepParams.current),
}));

const { useServerToday } = vi.hoisted(() => ({ useServerToday: vi.fn() }));
vi.mock('@/features/meeting/create-meeting/model/use-server-today', () => ({ useServerToday }));

type DraftPatch = Partial<ReturnType<typeof useCreateMeetingDraft.getState>>;

/** 단계를 열어 그린다. 단계는 스택이 화면에 넘기는 params로 들어온다. */
function renderStep(params: string): RenderResult {
  stepParams.current = params;
  return renderWithQuery(<CreateMeetingPage />);
}

beforeEach(() => {
  useServerToday.mockReturnValue({
    serverToday: '2026-07-01',
    status: 'success',
    refetch: vi.fn(),
  });
  useCreateMeetingDraft.getState().reset();
});

describe('모임 생성 진입 경로 결정', () => {
  beforeEach(() => {
    replace.mockClear();
    useCreateMeetingDraft.getState().reset();
  });

  // 유형 선택은 위저드 스텝이 아니라 HOME Drawer다. planningType이 없으면 흐름 자체가 없으므로
  // 위저드에 머물 수 없고 HOME으로 돌려보낸다 (crt-01.md §9-2/§9-3).
  it('모임 유형을 선택하지 않고 진입하면 HOME으로 이동한다', () => {
    renderStep('');

    expect(replace).toHaveBeenCalledWith('/home');
  });

  it('기본 정보가 남아 있어도 모임 유형이 없으면 HOME으로 이동한다', () => {
    useCreateMeetingDraft.setState({ name: '주말 등산', maxParticipants: 6, planningType: null });

    renderStep('');

    expect(replace).toHaveBeenCalledWith('/home');
  });

  it('모임 유형만 선택하고 기본 정보가 비어 있으면 기본 정보 화면으로 이동한다', () => {
    useCreateMeetingDraft.setState({ planningType: 'SCHEDULE_ONLY' });

    renderStep('');

    expect(replace).toHaveBeenCalledWith('/meetings/new/basic');
  });

  it('일정 조율 모임의 기본 정보 입력을 마치면 시간대 설정 화면으로 이동한다', () => {
    useCreateMeetingDraft.setState({
      planningType: 'SCHEDULE_ONLY',
      name: '주말 등산',
      maxParticipants: 6,
    });

    renderStep('');

    expect(replace).toHaveBeenCalledWith('/meetings/new/time-range');
  });
});

describe('기본 정보 단계', () => {
  /** 기본 정보 필수값(이름·인원)을 채운 draft. */
  function fillBasic() {
    useCreateMeetingDraft.setState({ name: '주말 등산', maxParticipants: 6 });
  }

  beforeEach(() => {
    push.mockClear();
    replace.mockClear();
    useCreateMeetingDraft.getState().reset();
  });

  it("should call router.push('/meetings/new/time-range') when 다음 is clicked with planningType 'SCHEDULE_ONLY'", async () => {
    const user = userEvent.setup();
    useCreateMeetingDraft.setState({ planningType: 'SCHEDULE_ONLY' });
    fillBasic();
    renderStep('step=basic');

    await user.click(screen.getByRole('button', { name: '다음' }));

    expect(push).toHaveBeenCalledWith('/meetings/new/time-range');
  });

  // 🚧 마감 기한 스텝 임시 비활성화 — 재활성화 시 목적지가 다시 '/meetings/new/deadline'이 된다.
  it("should call router.push('/meetings/new/cover') when 다음 is clicked with planningType 'PLACE_ONLY'", async () => {
    const user = userEvent.setup();
    useCreateMeetingDraft.setState({ planningType: 'PLACE_ONLY' });
    fillBasic();
    renderStep('step=basic');

    await user.click(screen.getByRole('button', { name: '다음' }));

    expect(push).toHaveBeenCalledWith('/meetings/new/cover');
  });

  // 유형이 없으면 흐름 자체가 없다. resolver를 한 번 거치지 않고 곧장 HOME으로 나간다.
  it("should call router.replace('/home') when planningType is null", () => {
    renderStep('step=basic');

    expect(replace).toHaveBeenCalledWith('/home');
  });
});

describe('시간 범위 단계', () => {
  beforeEach(() => {
    push.mockClear();
    replace.mockClear();
    useCreateMeetingDraft.setState({
      name: '주말 등산',
      maxParticipants: 6,
      planningType: 'SCHEDULE_ONLY',
      scheduleInputType: null,
      availableStartTime: null,
      availableEndTime: null,
    });
  });

  // 🚧 마감 기한 스텝 임시 비활성화 — 재활성화 시 목적지가 다시 '/meetings/new/deadline'이 된다.
  it("should push '/meetings/new/cover' when 다음 is clicked with a valid time range", async () => {
    useCreateMeetingDraft.setState({
      scheduleInputType: 'DATE_AND_TIME',
      availableStartTime: '09:00',
      availableEndTime: '18:00',
    });
    renderStep('step=time-range');

    await userEvent.click(screen.getByRole('button', { name: '다음' }));

    expect(push).toHaveBeenCalledWith('/meetings/new/cover');
  });

  // 유형이 없으면 흐름이 없다 → resolver를 거치지 않고 곧장 HOME으로(resolveEntryPath).
  it("should replace '/home' when planningType is null (guard)", () => {
    useCreateMeetingDraft.setState({ planningType: null });
    renderStep('step=time-range');

    expect(replace).toHaveBeenCalledWith('/home');
  });
});

describe('마감 기한 단계', () => {
  beforeEach(() => {
    push.mockClear();
    replace.mockClear();
    // 위치 계열: deadline 선행 스텝(basic·type)만 충족하면 진입 가능.
    useCreateMeetingDraft.setState({
      name: '주말 등산',
      maxParticipants: 6,
      planningType: 'PLACE_ONLY',
      deadlineMinutes: null,
      noDeadline: false,
    });
  });

  // 🚧 마감 기한(CRT-04) 임시 비활성화 — 스텝 흐름에서 빠져 이 경로는 진입할 수 없다.
  //   재활성화하면 이 테스트를 지우고 아래 주석 처리된 원래 테스트를 되살린다.
  it('마감 기한 스텝이 비활성화된 동안에는 화면을 그리지 않고 흐름 안으로 되돌린다', () => {
    renderStep('step=deadline');

    expect(screen.queryByRole('button', { name: '다음' })).not.toBeInTheDocument();
    // 되돌아갈 곳은 가드가 아니라 resolveEntryPath가 정한다 = 아직 못 채운 첫 스텝(출발지).
    expect(replace).toHaveBeenCalledWith('/meetings/new/departure');
    expect(push).not.toHaveBeenCalled();
  });

  // 🚧 마감 기한 재활성화 시 되살릴 테스트.
  // TODO(cover): cover 재삽입 시 deadline 다음 목적지는 다시 '/meetings/new/cover'가 된다.
  // it("should push '/meetings/new/created' when 다음 is clicked with a valid deadline (cover deferred)", async () => {
  //   useCreateMeetingDraft.setState({ deadlineMinutes: 1440 });
  //   renderStep('step=deadline');
  //
  //   await userEvent.click(screen.getByRole('button', { name: '다음' }));
  //
  //   expect(push).toHaveBeenCalledWith('/meetings/new/created');
  // });
});

describe('입력 완료 안내 단계', () => {
  /** created 스텝 가드를 통과하는 최소 draft(basic·type·time-range·deadline 완성). */
  const completedDraft = {
    name: '주말 등산',
    maxParticipants: 6,
    noDeadline: true,
    deadlineMinutes: null,
  };

  beforeEach(() => {
    push.mockClear();
    replace.mockClear();
    useCreateMeetingDraft.setState({
      ...completedDraft,
      planningType: null,
      scheduleInputType: null,
    });
  });

  it("should push '/meetings/new/schedule/dates' when '내 정보 입력하기' is clicked given SCHEDULE_ONLY and DATE_AND_TIME", async () => {
    useCreateMeetingDraft.setState({
      ...completedDraft,
      planningType: 'SCHEDULE_ONLY',
      scheduleInputType: 'DATE_AND_TIME',
      availableStartTime: '17:00',
      availableEndTime: '23:00',
    });
    renderStep('step=created');

    await userEvent.click(screen.getByRole('button', { name: '내 정보 입력하기' }));

    expect(push).toHaveBeenCalledWith('/meetings/new/schedule/dates');
  });

  it("should push '/meetings/new/schedule/dates' when '내 정보 입력하기' is clicked given SCHEDULE_ONLY and DATE_ONLY", async () => {
    useCreateMeetingDraft.setState({
      ...completedDraft,
      planningType: 'SCHEDULE_ONLY',
      scheduleInputType: 'DATE_ONLY',
    });
    renderStep('step=created');

    await userEvent.click(screen.getByRole('button', { name: '내 정보 입력하기' }));

    expect(push).toHaveBeenCalledWith('/meetings/new/schedule/dates');
  });

  it("should push '/meetings/new/departure' when '내 정보 입력하기' is clicked given PLACE_ONLY", async () => {
    useCreateMeetingDraft.setState({ ...completedDraft, planningType: 'PLACE_ONLY' });
    renderStep('step=created');

    await userEvent.click(screen.getByRole('button', { name: '내 정보 입력하기' }));

    expect(push).toHaveBeenCalledWith('/meetings/new/departure');
  });

  it('should replace to the first unfilled step and render nothing when preceding steps are incomplete', () => {
    useCreateMeetingDraft.setState({ name: '', planningType: 'SCHEDULE_ONLY' });
    renderStep('step=created');

    expect(replace).toHaveBeenCalledWith('/meetings/new/basic');
    expect(screen.queryByText('약속을 만들었어요!')).not.toBeInTheDocument();
  });
});

describe('후보 날짜 단계', () => {
  /** schedule-dates 스텝 가드를 통과하는 최소 draft. */
  const completedDraft: DraftPatch = {
    name: '주말 등산',
    maxParticipants: 6,
    noDeadline: true,
    planningType: 'SCHEDULE_ONLY',
    scheduleCandidateDates: ['2026-07-10'],
  };

  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    push.mockClear();
    replace.mockClear();
    useServerToday.mockReturnValue({
      serverToday: '2026-07-10',
      status: 'success',
      refetch: vi.fn(),
    });
    useCreateMeetingDraft.setState({ ...completedDraft, scheduleInputType: 'DATE_AND_TIME' });
  });

  it("should call router.push('/meetings/new/schedule/times') when 다음 is clicked given DATE_AND_TIME", async () => {
    useCreateMeetingDraft.setState({
      ...completedDraft,
      scheduleInputType: 'DATE_AND_TIME',
      availableStartTime: '17:00',
      availableEndTime: '23:00',
    });
    renderStep('step=schedule&substep=dates');

    await userEvent.click(screen.getByRole('button', { name: '다음' }));

    expect(push).toHaveBeenCalledWith('/meetings/new/schedule/times');
  });

  it('DATE_ONLY면 마지막 스텝이라 다음을 탭하면 제출하고 초대 화면으로 바꾼다', async () => {
    useCreateMeetingDraft.setState({ ...completedDraft, scheduleInputType: 'DATE_ONLY' });
    renderStep('step=schedule&substep=dates');

    await userEvent.click(screen.getByRole('button', { name: '다음' }));

    // 다음 스텝이 없으므로 push가 아니라 제출 → replace다.
    expect(push).not.toHaveBeenCalled();
    // 공유 링크를 만들 수 있는 값이 생성 응답에만 있어 inviteCode를 쿼리로 넘긴다.
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith('/meetings/42/invite?code=5UKSN9MC2M')
    );

    // draft를 비우면 아직 마운트된 위저드가 리렌더되고, 가드가 빈 draft를 보고 홈으로
    // 되돌린다. 마지막 이동이 초대 화면이어야 한다 — toHaveBeenCalledWith는 여러 번
    // 불린 것 중 하나만 맞아도 통과하므로 마지막 호출을 본다.
    expect(replace).toHaveBeenLastCalledWith('/meetings/42/invite?code=5UKSN9MC2M');
  });

  it('inviteCode 없이 성공하면 쿼리 없이 초대 화면으로 바꾼다', async () => {
    server.use(http.post('*/api/meetings', () => HttpResponse.json({ meetingId: 42 })));
    useCreateMeetingDraft.setState({ ...completedDraft, scheduleInputType: 'DATE_ONLY' });
    renderStep('step=schedule&substep=dates');

    await userEvent.click(screen.getByRole('button', { name: '다음' }));

    // 응답 필드가 전부 optional이다. 링크는 못 만들어도 화면 자체는 열어준다.
    await waitFor(() => expect(replace).toHaveBeenLastCalledWith('/meetings/42/invite'));
  });

  it("should replace to '/meetings/new/basic' and render nothing when preceding steps are incomplete", () => {
    useCreateMeetingDraft.setState({ ...completedDraft, name: '' });
    renderStep('step=schedule&substep=dates');

    // resolveEntryPath는 첫 미완성 스텝으로 보낸다. 여기선 name이 비어 basic이 미완성이다.
    expect(replace).toHaveBeenCalledWith('/meetings/new/basic');
    expect(screen.queryByRole('button', { name: '다음' })).not.toBeInTheDocument();
  });
});

describe('가능 시간 단계', () => {
  /** schedule-times 스텝 가드를 통과하는 최소 draft. */
  const completedDraft: DraftPatch = {
    name: '주말 등산',
    maxParticipants: 6,
    noDeadline: true,
    planningType: 'SCHEDULE_ONLY',
    scheduleInputType: 'DATE_AND_TIME',
    availableStartTime: '18:00',
    availableEndTime: '21:00',
    scheduleCandidateDates: ['2026-07-10'],
  };

  beforeEach(() => {
    push.mockClear();
    replace.mockClear();
    useServerToday.mockReturnValue({
      serverToday: '2026-07-01',
      status: 'success',
      refetch: vi.fn(),
    });
    useCreateMeetingDraft.setState(completedDraft);
  });

  it('should render the grid when preceding steps are complete', () => {
    const { container } = renderStep('step=schedule&substep=times');

    expect(container.querySelectorAll('[data-cell-key]')).toHaveLength(3);
  });

  it('앞 스텝이 미완성이면 첫 미완성 스텝으로 replace하고 아무것도 렌더하지 않는다', () => {
    useCreateMeetingDraft.setState({ ...completedDraft, scheduleCandidateDates: [] });
    renderStep('step=schedule&substep=times');

    // resolveEntryPath는 첫 미완성 스텝으로 보낸다. 여기선 후보 날짜가 비어 schedule-dates가 미완성이다.
    expect(replace).toHaveBeenCalledWith('/meetings/new/schedule/dates');
    expect(screen.queryByRole('button', { name: '다음' })).not.toBeInTheDocument();
  });

  it("planningType이 'SCHEDULE_AND_PLACE'일 때 다음을 탭하면 '/meetings/new/departure'로 이동한다", async () => {
    useCreateMeetingDraft.setState({
      ...completedDraft,
      planningType: 'SCHEDULE_AND_PLACE',
      scheduleResponse: {
        availableTimeRanges: [
          { candidateDate: '2026-07-10', startTime: '18:00', endTime: '19:00' },
        ],
      },
    });
    renderStep('step=schedule&substep=times');

    await userEvent.click(screen.getByRole('button', { name: '다음' }));

    expect(push).toHaveBeenCalledWith('/meetings/new/departure');
  });
});

describe('출발지 단계', () => {
  /** departure 스텝 가드를 통과하는 최소 draft (PLACE_ONLY 흐름). */
  const completedDraft: DraftPatch = {
    name: '주말 등산',
    maxParticipants: 6,
    noDeadline: true,
    planningType: 'PLACE_ONLY',
    departure: null,
    transportationMode: null,
  };

  beforeEach(() => {
    push.mockClear();
    replace.mockClear();
    useCreateMeetingDraft.setState(completedDraft);
  });

  it('PLACE_ONLY draft로 진입하면 출발지 화면이 보인다', () => {
    renderStep('step=departure');

    expect(screen.getByRole('radio', { name: '대중교통' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '다음' })).toBeDisabled();
  });

  it("출발지 필드를 탭하면 '/meetings/new/departure/search'로 이동한다", async () => {
    renderStep('step=departure');

    await userEvent.click(screen.getByRole('button', { name: /출발지/ }));

    expect(push).toHaveBeenCalledWith('/meetings/new/departure/search');
  });

  it('SCHEDULE_ONLY draft로 직접 진입하면 가드가 resolver로 되돌린다', () => {
    useCreateMeetingDraft.setState({ ...completedDraft, planningType: 'SCHEDULE_ONLY' });
    renderStep('step=departure');

    // SCHEDULE_ONLY 흐름에는 departure 스텝이 없다 → 진입 불가.
    expect(replace).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: '다음' })).not.toBeInTheDocument();
  });
});

describe('이전 단계로 스와이프', () => {
  const press = (x: number): void => {
    fireEvent.touchStart(screen.getByRole('main'), { touches: [{ clientX: x, clientY: 300 }] });
  };
  const drag = (x: number): void => {
    fireEvent.touchMove(screen.getByRole('main'), { touches: [{ clientX: x, clientY: 300 }] });
  };
  const release = (x: number): void => {
    fireEvent.touchEnd(screen.getByRole('main'), {
      changedTouches: [{ clientX: x, clientY: 300 }],
    });
  };
  const findPreview = (): HTMLElement | null =>
    document.querySelector<HTMLElement>('[data-step-layer="previous"]');

  beforeEach(() => {
    replace.mockClear();
    useCreateMeetingDraft.setState({
      planningType: 'PLACE_ONLY',
      name: '주말 등산',
      maxParticipants: 6,
    });
  });

  it('미는 동안 이전 단계가 입력한 값 그대로 옆에 따라오고, 놓으면 한 단계만 되돌아간다', async () => {
    renderStep('step=cover');
    expect(findPreview()).toBeNull();

    press(10);
    drag(200);
    expect(findPreview()).toHaveAttribute('inert');
    expect(findPreview()?.querySelector('input')).toHaveValue('주말 등산');

    release(200);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/meetings/new/basic'));
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it('따라오던 단계가 그대로 현재 단계가 되고, 다시 들어오는 효과가 없다', () => {
    const { rerender } = renderStep('step=cover');
    press(10);
    drag(200);
    const input = findPreview()?.querySelector('input');

    stepParams.current = 'step=basic';
    rerender(<CreateMeetingPage />);

    expect(findPreview()).toBeNull();
    const layer = document.querySelector('[data-step-layer="current"]');
    expect(layer?.querySelector('input')).toBe(input);
    expect(layer?.className).not.toContain('animate-in');
  });

  it('덜 밀고 놓으면 이전 단계가 사라지고 토스트 높이는 남는다', async () => {
    renderStep('step=cover');
    const readToastOffset = (): string =>
      document.documentElement.style.getPropertyValue('--toast-bottom-offset');
    expect(readToastOffset()).not.toBe('');

    press(10);
    drag(35);
    release(35);

    await waitFor(() => expect(findPreview()).toBeNull());
    expect(replace).not.toHaveBeenCalled();
    expect(readToastOffset()).not.toBe('');
  });

  it('첫 단계에서는 밀어도 움직이지 않고 입력이 남는다', () => {
    renderStep('step=basic');

    press(10);
    drag(200);

    expect(findPreview()).toBeNull();
    release(200);
    expect(replace).not.toHaveBeenCalled();
    expect(useCreateMeetingDraft.getState().name).toBe('주말 등산');
  });
});

describe('단계 전환 방향', () => {
  it('처음에는 효과가 없고, 다음은 오른쪽에서 이전은 왼쪽에서 들어온다', () => {
    useCreateMeetingDraft.setState({
      planningType: 'PLACE_ONLY',
      name: '주말 등산',
      maxParticipants: 6,
    });
    const { rerender } = renderStep('step=basic');
    const readClass = (): string =>
      document.querySelector('[data-step-layer="current"]')?.className ?? '';
    expect(readClass()).not.toContain('animate-in');

    stepParams.current = 'step=cover';
    rerender(<CreateMeetingPage />);
    expect(readClass()).toContain('slide-in-from-right');

    stepParams.current = 'step=basic';
    rerender(<CreateMeetingPage />);
    expect(readClass()).toContain('slide-in-from-left');
  });
});
