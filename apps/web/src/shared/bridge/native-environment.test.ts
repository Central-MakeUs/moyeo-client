import { afterEach, describe, expect, it } from 'vitest';

import { isNativeApp } from './native-environment';

const originalUserAgent = navigator.userAgent;

function stubUserAgent(userAgent: string) {
  Object.defineProperty(navigator, 'userAgent', { configurable: true, value: userAgent });
}

afterEach(() => {
  stubUserAgent(originalUserAgent);
});

describe('isNativeApp', () => {
  it('userAgent에 MoyeoNative/ 가 있으면 true를 반환한다', () => {
    stubUserAgent('Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile MoyeoNative/1.0.3');

    expect(isNativeApp()).toBe(true);
  });

  it('마커가 없는 1.0.2 이하 앱이나 브라우저면 false를 반환한다', () => {
    stubUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1');

    expect(isNativeApp()).toBe(false);
  });
});
