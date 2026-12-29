'use client';

import type { BackResultState, NativeToWebMessage } from '@repo/types';

import { postMessageToNative, useNativeMessageListener } from '@/shared/bridge';
import { runBackHandlers } from '@/shared/lib/back-handler';
import { isStackAtRoot } from '@/shared/lib/navigation';

/**
 * 스택이 없을 때 뒤로가기로 앱을 벗어나도 되는 주소.
 *
 * 스택 화면이면 스택에 묻는다(`isStackAtRoot`). `/home`은 스택을 불러오는 짧은 동안에만 쓰인다.
 */
const ROOT_PATHS = ['/', '/home'];

/** 스택의 history-sync는 주소 끝에 `/`를 붙인다(`/home/`). 떼고 비교한다. */
function isRootPath(pathname: string): boolean {
  return ROOT_PATHS.includes(pathname.replace(/(.)\/$/, '$1'));
}

function handleBackPress(): BackResultState {
  if (runBackHandlers()) {
    return 'handled';
  }
  const isAtRoot = isStackAtRoot() ?? isRootPath(window.location.pathname);
  return isAtRoot ? 'exit' : 'passthrough';
}

function handleNativeMessage(message: NativeToWebMessage): void {
  if (message.type !== 'BACK_PRESSED') {
    return;
  }
  postMessageToNative({
    type: 'BACK_RESULT',
    requestId: message.requestId,
    payload: { state: handleBackPress() },
  });
}

/**
 * 네이티브 뒤로가기를 웹이 먼저 처리한다.
 *
 * 열린 오버레이나 뒤로가기 버튼이 등록해 둔 핸들러가 있으면 그쪽에 맡기고,
 * 없으면 시작 화면인지에 따라 앱 종료(`exit`)와 방문 기록 이동(`passthrough`)을 구분한다.
 *
 * 렌더링 결과가 없는 동작 전용 컴포넌트다.
 */
export function NativeBackProvider() {
  useNativeMessageListener(handleNativeMessage);

  return null;
}
