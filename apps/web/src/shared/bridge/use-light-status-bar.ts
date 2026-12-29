'use client';

import { useEffect } from 'react';

import { postMessageToNative } from './use-bridge';

/** 지금 흰 글자를 요청 중인 화면 수. 화면 위에 다른 어두운 화면이 겹칠 수 있어 개수로 센다. */
let lightRequestCount = 0;

/**
 * `isLight`인 동안 앱 상태바의 시계·배터리를 흰 글자로 바꾼다. 어두운 배경이 상태바 뒤까지
 * 이어지는 화면에서 쓴다. 요청하는 화면이 없으면 검은 글자다.
 *
 * 스택 아래 깔린 화면은 언마운트되지 않으므로 호출부가 `isActive`를 함께 봐야 한다.
 */
export function useLightStatusBar(isLight: boolean): void {
  useEffect(() => {
    if (!isLight) {
      return;
    }

    lightRequestCount += 1;
    if (lightRequestCount === 1) {
      postMessageToNative({ type: 'STATUS_BAR_STYLE', payload: { style: 'light' } });
    }

    return () => {
      lightRequestCount -= 1;
      if (lightRequestCount === 0) {
        postMessageToNative({ type: 'STATUS_BAR_STYLE', payload: { style: 'dark' } });
      }
    };
  }, [isLight]);
}
