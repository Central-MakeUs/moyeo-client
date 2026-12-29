import type { NativeToWebMessage } from '@repo/types';
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { registerStackNavigator } from '@/shared/lib/navigation';

import { NativeBackProvider } from './native-back-provider';

const { bridge } = vi.hoisted(() => ({
  bridge: {
    postMessageToNative: vi.fn(),
    listener: undefined as ((message: NativeToWebMessage) => void) | undefined,
  },
}));

vi.mock('@/shared/bridge', () => ({
  postMessageToNative: bridge.postMessageToNative,
  useNativeMessageListener: (listener: (message: NativeToWebMessage) => void) => {
    bridge.listener = listener;
  },
}));

function pressBackAt(pathname: string): void {
  window.history.replaceState(null, '', pathname);
  render(<NativeBackProvider />);
  bridge.listener?.({ type: 'BACK_PRESSED', requestId: 'back-1' });
}

beforeEach(() => {
  bridge.postMessageToNative.mockReset();
});

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('NativeBackProvider', () => {
  it.each(['/', '/home', '/home/'])('시작 화면 %s에서는 앱 종료(exit)로 답한다', (pathname) => {
    pressBackAt(pathname);

    expect(bridge.postMessageToNative).toHaveBeenCalledWith(
      expect.objectContaining({ payload: { state: 'exit' } })
    );
  });

  it('시작 화면이 아닌 /mypage/에서는 방문 기록 이동(passthrough)으로 답한다', () => {
    pressBackAt('/mypage/');

    expect(bridge.postMessageToNative).toHaveBeenCalledWith(
      expect.objectContaining({ payload: { state: 'passthrough' } })
    );
  });

  // 스택은 닫히는 전환이 끝난 뒤에 주소를 바꾼다. 그 사이의 뒤로가기도 맞게 답해야 한다.
  it.each([
    { isAtRoot: true, pathname: '/mypage/', state: 'exit' },
    { isAtRoot: false, pathname: '/home/', state: 'passthrough' },
  ])(
    '스택이 있으면 주소($pathname)가 아니라 맨 위 화면으로 판단한다: $state',
    ({ isAtRoot, pathname, state }) => {
      const unregister = registerStackNavigator({
        navigate: () => true,
        isAtRoot: () => isAtRoot,
      });

      pressBackAt(pathname);
      unregister();

      expect(bridge.postMessageToNative).toHaveBeenCalledWith(
        expect.objectContaining({ payload: { state } })
      );
    }
  );
});
