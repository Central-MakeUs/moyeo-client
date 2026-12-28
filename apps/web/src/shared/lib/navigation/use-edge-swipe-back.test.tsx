import * as React from 'react';

import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useEdgeSwipeBack } from './use-edge-swipe-back';

const onSwipeStart = vi.fn();
const onSwipeCancel = vi.fn();
const onSwipeBack = vi.fn();

function Screen({ isEnabled = true }: { isEnabled?: boolean }): React.JSX.Element {
  const screenRef = React.useRef<HTMLDivElement>(null);
  useEdgeSwipeBack({
    screenRef,
    contentSelector: '[data-testid="content"]',
    previousSelector: '[data-testid="previous"]',
    onSwipeStart,
    onSwipeCancel,
    onSwipeBack: isEnabled ? onSwipeBack : null,
  });
  return (
    <div ref={screenRef} data-testid="screen">
      <div data-testid="previous" />
      <div data-testid="content" />
    </div>
  );
}

type Point = [x: number, y: number];

function press([x, y]: Point): void {
  fireEvent.touchStart(screen.getByTestId('screen'), { touches: [{ clientX: x, clientY: y }] });
}

function drag([x, y]: Point): void {
  fireEvent.touchMove(screen.getByTestId('screen'), { touches: [{ clientX: x, clientY: y }] });
}

/** 천천히 놓는다. 튕기기로 보지 않게 시간을 흘린다. */
function release([x, y]: Point, elapsedMs = 1000): void {
  vi.advanceTimersByTime(elapsedMs);
  fireEvent.touchEnd(screen.getByTestId('screen'), {
    changedTouches: [{ clientX: x, clientY: y }],
  });
}

function waitUntilSettled(): void {
  act(() => vi.advanceTimersByTime(500));
}

describe('useEdgeSwipeBack', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    onSwipeStart.mockClear();
    onSwipeCancel.mockClear();
    onSwipeBack.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it('미는 동안 내용이 손가락을 따라 움직이고, 충분히 밀고 놓으면 한 번 부른다', () => {
    render(<Screen />);

    press([10, 300]);
    drag([150, 310]);
    expect(screen.getByTestId('content').style.transform).toBe('translate3d(140px, 0, 0)');
    expect(onSwipeStart).toHaveBeenCalledTimes(1);
    expect(onSwipeBack).not.toHaveBeenCalled();

    release([150, 310]);
    waitUntilSettled();

    expect(onSwipeBack).toHaveBeenCalledTimes(1);
    expect(onSwipeCancel).not.toHaveBeenCalled();
    // 이전 화면이 그대로 지금 화면이 되므로 움직인 흔적이 남으면 안 된다.
    expect(screen.getByTestId('previous').style.transform).toBe('');
  });

  it('조금만 밀고 놓으면 제자리로 돌아온다', () => {
    render(<Screen />);

    press([10, 300]);
    drag([60, 300]);
    release([60, 300]);
    waitUntilSettled();

    expect(onSwipeBack).not.toHaveBeenCalled();
    expect(onSwipeCancel).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('content').style.transform).toBe('');
  });

  it('짧아도 빠르게 튕기면 부른다', () => {
    render(<Screen />);

    press([10, 300]);
    drag([60, 300]);
    release([60, 300], 50);
    waitUntilSettled();

    expect(onSwipeBack).toHaveBeenCalledTimes(1);
  });

  it.each<[string, Point, Point]>([
    ['화면 가운데에서 시작', [100, 300], [300, 300]],
    ['세로로 스크롤', [10, 300], [80, 100]],
  ])('%s하면 움직이지 않는다', (_, start, end) => {
    render(<Screen />);

    press(start);
    drag(end);
    expect(screen.getByTestId('content').style.transform).toBe('');
    release(end);
    waitUntilSettled();

    expect(onSwipeBack).not.toHaveBeenCalled();
  });

  it('OS가 터치를 가져가면 부르지 않고 제자리로 돌린다', () => {
    render(<Screen />);

    press([10, 300]);
    drag([150, 300]);
    fireEvent.touchCancel(screen.getByTestId('screen'));
    waitUntilSettled();

    expect(onSwipeBack).not.toHaveBeenCalled();
    expect(screen.getByTestId('content').style.transform).toBe('');
  });

  it('콜백이 null이면 밀어도 움직이지 않는다', () => {
    render(<Screen isEnabled={false} />);

    press([10, 300]);
    drag([150, 300]);

    expect(screen.getByTestId('content').style.transform).toBe('');
  });

  it('밀려나는 사이 막히면 부르지 않고 제자리로 돌린다', () => {
    const { rerender } = render(<Screen />);

    press([10, 300]);
    drag([150, 300]);
    release([150, 300]);
    rerender(<Screen isEnabled={false} />);
    waitUntilSettled();

    expect(onSwipeBack).not.toHaveBeenCalled();
    expect(screen.getByTestId('content').style.transform).toBe('');
  });
});
