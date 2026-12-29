import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { StackScreenProvider } from '@/shared/lib/navigation';
import { Toaster } from '@/shared/ui/toast';

import { PULL_TO_REFRESH_FAILURE_MESSAGE, PullToRefresh } from './pull-to-refresh';
import { MIN_REFRESH_DURATION_MS, REFRESH_TIMEOUT_MS } from './use-pull-to-refresh';

interface Point {
  x: number;
  y: number;
}

/** 손가락의 0.75배로 센다. 200px는 150px라 기준(88px)을 넘고, 100px는 75px라 못 미친다. */
const ENOUGH_PULL = 200;
const SHORT_PULL = 100;

// jsdom에는 Touch 생성자가 없어 touches만 채운 이벤트를 만든다.
function dispatchTouch(type: string, ...points: Point[]): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'touches', {
    value: points.map(({ x, y }) => ({ clientX: x, clientY: y })),
  });
  act(() => {
    screen.getByText('목록').dispatchEvent(event);
  });
  return event;
}

function pull(distance: number): Event {
  dispatchTouch('touchstart', { x: 0, y: 0 });
  return dispatchTouch('touchmove', { x: 0, y: distance });
}

function pullAndRelease(distance = ENOUGH_PULL) {
  pull(distance);
  dispatchTouch('touchend');
}

function renderPullToRefresh(onRefresh: () => Promise<unknown>) {
  return render(
    <Toaster>
      <PullToRefresh onRefresh={onRefresh}>
        <p>목록</p>
      </PullToRefresh>
    </Toaster>
  );
}

function advance(milliseconds: number) {
  return act(() => vi.advanceTimersByTimeAsync(milliseconds));
}

describe('PullToRefresh', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(async () => {
    // 토스트는 모듈 하나가 관리해 다음 테스트로 샌다. 닫힐 때까지 보낸다.
    await advance(60_000);
    vi.useRealTimers();
  });

  it('충분히 당겼다 놓으면 새로고침하고, 빨리 끝나도 최소 시간은 진행 중이라고 알린다', async () => {
    const onRefresh = vi.fn(() => Promise.resolve());
    renderPullToRefresh(onRefresh);

    pullAndRelease();
    expect(onRefresh).toHaveBeenCalledTimes(1);

    await advance(MIN_REFRESH_DURATION_MS - 1);
    expect(screen.getByText('새로고침 중')).toBeInTheDocument();

    await advance(1);
    expect(screen.queryByText('새로고침 중')).not.toBeInTheDocument();
  });

  it('조금만 당겼다 놓으면 새로고침하지 않는다', () => {
    const onRefresh = vi.fn(() => Promise.resolve());
    renderPullToRefresh(onRefresh);

    pullAndRelease(SHORT_PULL);

    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('새로고침 중에 다시 당겨도 한 번만 실행한다', () => {
    const onRefresh = vi.fn(() => new Promise(() => {}));
    renderPullToRefresh(onRefresh);

    pullAndRelease();
    pullAndRelease();

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('가로로 먼저 움직이면 이후 아래로 움직여도 당기지 않는다', () => {
    const onRefresh = vi.fn(() => Promise.resolve());
    renderPullToRefresh(onRefresh);

    dispatchTouch('touchstart', { x: 0, y: 0 });
    dispatchTouch('touchmove', { x: 20, y: 4 });
    const moveEvent = dispatchTouch('touchmove', { x: 20, y: ENOUGH_PULL });
    dispatchTouch('touchend');

    expect(moveEvent.defaultPrevented).toBe(false);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('당기는 중에 두 번째 손가락이 닿으면 새로고침하지 않는다', () => {
    const onRefresh = vi.fn(() => Promise.resolve());
    renderPullToRefresh(onRefresh);

    pull(ENOUGH_PULL);
    dispatchTouch('touchstart', { x: 0, y: ENOUGH_PULL }, { x: 50, y: 50 });
    dispatchTouch('touchend');

    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('바로 실패해도 최소 시간이 지난 뒤 토스트로 알리고 다시 당길 수 있다', async () => {
    const onRefresh = vi.fn(() => Promise.reject(new Error('network')));
    renderPullToRefresh(onRefresh);

    pullAndRelease();
    await advance(MIN_REFRESH_DURATION_MS - 1);
    expect(screen.queryByText(PULL_TO_REFRESH_FAILURE_MESSAGE)).not.toBeInTheDocument();

    await advance(1);
    expect(screen.getByText(PULL_TO_REFRESH_FAILURE_MESSAGE)).toBeInTheDocument();

    pullAndRelease();
    expect(onRefresh).toHaveBeenCalledTimes(2);
  });

  it('제한 시간 안에 끝나지 않으면 실패로 알린다', async () => {
    renderPullToRefresh(() => new Promise(() => {}));

    pullAndRelease();
    await advance(REFRESH_TIMEOUT_MS - 1);
    expect(screen.queryByText(PULL_TO_REFRESH_FAILURE_MESSAGE)).not.toBeInTheDocument();

    await advance(1);
    expect(screen.getByText(PULL_TO_REFRESH_FAILURE_MESSAGE)).toBeInTheDocument();
    expect(screen.queryByText('새로고침 중')).not.toBeInTheDocument();
  });

  it('기다리는 동안 다른 화면을 열었으면 실패를 알리지 않는다', async () => {
    const onRefresh = () => new Promise(() => {});
    const renderScreen = (isActive: boolean) => (
      <Toaster>
        <StackScreenProvider value={{ isInStack: true, isActive, hasEntered: true }}>
          <PullToRefresh onRefresh={onRefresh}>
            <p>목록</p>
          </PullToRefresh>
        </StackScreenProvider>
      </Toaster>
    );
    const { rerender } = render(renderScreen(true));

    pullAndRelease();
    rerender(renderScreen(false));
    await advance(REFRESH_TIMEOUT_MS);

    expect(screen.queryByText(PULL_TO_REFRESH_FAILURE_MESSAGE)).not.toBeInTheDocument();
  });
});
