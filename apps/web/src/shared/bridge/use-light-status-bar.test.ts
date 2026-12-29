import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLightStatusBar } from './use-light-status-bar';

describe('useLightStatusBar', () => {
  const postMessage = vi.fn();
  const sentStyles = () =>
    postMessage.mock.calls.map(([raw]) => JSON.parse(raw as string).payload.style as string);

  beforeEach(() => {
    window.ReactNativeWebView = { postMessage };
  });

  afterEach(() => {
    delete window.ReactNativeWebView;
    postMessage.mockReset();
  });

  it('흰 글자가 필요 없는 화면은 앱에 아무것도 보내지 않는다', () => {
    renderHook(() => useLightStatusBar(false)).unmount();

    expect(postMessage).not.toHaveBeenCalled();
  });

  it('값이 바뀌면 그에 맞는 글자색을 보낸다', () => {
    const { rerender, unmount } = renderHook(({ isLight }) => useLightStatusBar(isLight), {
      initialProps: { isLight: true },
    });
    rerender({ isLight: false });
    unmount();

    expect(sentStyles()).toEqual(['light', 'dark']);
  });

  it('겹친 화면이 닫혀도 아래 화면이 흰 글자를 요청 중이면 검은 글자로 바꾸지 않는다', () => {
    const below = renderHook(() => useLightStatusBar(true));
    const above = renderHook(() => useLightStatusBar(true));

    above.unmount();
    expect(sentStyles()).toEqual(['light']);

    below.unmount();
    expect(sentStyles()).toEqual(['light', 'dark']);
  });
});
