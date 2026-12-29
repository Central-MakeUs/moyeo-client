import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { runBackHandlers } from '@/shared/lib/back-handler';
import { useSubmissionLock } from '@/shared/lib/submission-lock';

import { useCreateMeetingDraft } from '../model/create-meeting-draft';
import { BackButton } from './back-button';

const { back, push, replace, stepParams } = vi.hoisted(() => ({
  back: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
  stepParams: { current: 'step=basic' },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back, push, replace }),
  useSearchParams: () => new URLSearchParams(stepParams.current),
}));

/** 현재 스텝을 바꾼다. 스텝은 스택이 화면에 넘기는 params로 들어온다. */
function setStep(next: string) {
  stepParams.current = `step=${next}`;
}

async function clickBack() {
  await userEvent.click(screen.getByRole('button', { name: '뒤로가기' }));
}

describe('위저드 뒤로가기 버튼', () => {
  beforeEach(() => {
    back.mockClear();
    push.mockClear();
    replace.mockClear();
    setStep('basic');
    useSubmissionLock.getState().unlock();
    useCreateMeetingDraft.getState().reset();
  });

  it('첫 스텝에서는 HOME으로 나가고, 화면이 사라질 때 draft를 비운다', async () => {
    useCreateMeetingDraft.setState({ planningType: 'SCHEDULE_ONLY', name: '주말 등산' });
    const { unmount } = render(<BackButton />);

    await clickBack();

    expect(replace).toHaveBeenCalledWith('/home');
    // 바로 비우면 밀려나는 위저드가 빈 화면으로 보인다.
    expect(useCreateMeetingDraft.getState().name).toBe('주말 등산');

    unmount();
    expect(useCreateMeetingDraft.getState().name).toBe('');
    expect(useCreateMeetingDraft.getState().planningType).toBeNull();
  });

  // 🚧 마감 기한 스텝 임시 비활성화로, 중간 스텝 예시를 'deadline' 대신 'time-range'로 든다.
  //   (재활성화 시 'deadline' → '/meetings/new/time-range' 케이스로 되돌린다)
  it('중간 스텝에서는 이전 스텝으로 되돌아간다', async () => {
    useCreateMeetingDraft.setState({
      planningType: 'SCHEDULE_ONLY',
      scheduleInputType: 'DATE_AND_TIME',
    });
    setStep('time-range');
    render(<BackButton />);

    await clickBack();

    // push면 단계가 기록에 계속 쌓인다. 지나온 단계로 되돌리는 것은 replace다.
    expect(replace).toHaveBeenCalledWith('/meetings/new/basic');
    expect(push).not.toHaveBeenCalled();
  });

  it('스텝이 아닌 주소에서도 HOME으로 나간다', async () => {
    useCreateMeetingDraft.setState({ planningType: 'SCHEDULE_ONLY', name: '주말 등산' });
    setStep('unknown');
    render(<BackButton />);

    await clickBack();

    expect(replace).toHaveBeenCalledWith('/home');
  });

  it('HOME으로 나가는 것이 아니면 화면이 사라져도 draft를 비우지 않는다', () => {
    useCreateMeetingDraft.setState({ planningType: 'SCHEDULE_ONLY', name: '주말 등산' });
    const { unmount } = render(<BackButton />);

    unmount();

    expect(useCreateMeetingDraft.getState().name).toBe('주말 등산');
  });

  it('should not call router.back() when clicked (history 비의존)', async () => {
    useCreateMeetingDraft.setState({ planningType: 'SCHEDULE_ONLY' });
    render(<BackButton />);

    await clickBack();

    expect(back).not.toHaveBeenCalled();
  });

  it('제출 중에는 뒤로가기 버튼이 잠긴다', () => {
    useSubmissionLock.getState().lock();
    render(<BackButton />);

    expect(screen.getByRole('button', { name: '뒤로가기' })).toBeDisabled();
  });

  it('제출 중에는 하드웨어 뒤로가기가 위저드를 벗어나지 않는다', () => {
    useSubmissionLock.getState().lock();
    render(<BackButton />);

    expect(runBackHandlers()).toBe(true);
    expect(replace).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });
});
