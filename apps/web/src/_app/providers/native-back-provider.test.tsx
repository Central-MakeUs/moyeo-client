import type { NativeToWebMessage } from '@repo/types';
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NativeBackProvider } from './native-back-provider';

const { bridge, route } = vi.hoisted(() => ({
  bridge: {
    postMessageToNative: vi.fn(),
    listener: undefined as ((message: NativeToWebMessage) => void) | undefined,
  },
  route: { pathname: '/' },
}));

vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));

vi.mock('@/shared/bridge', () => ({
  postMessageToNative: bridge.postMessageToNative,
  useNativeMessageListener: (listener: (message: NativeToWebMessage) => void) => {
    bridge.listener = listener;
  },
}));

function pressBackAt(pathname: string): void {
  route.pathname = pathname;
  render(<NativeBackProvider />);
  bridge.listener?.({ type: 'BACK_PRESSED', requestId: 'back-1' });
}

beforeEach(() => {
  bridge.postMessageToNative.mockReset();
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
});
