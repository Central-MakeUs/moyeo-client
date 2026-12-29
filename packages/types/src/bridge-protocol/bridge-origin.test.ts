import { describe, expect, it } from 'vitest';

import { isAllowedBridgeOrigin } from './bridge-origin';

const ALLOWED_URL = 'https://www.moyeo.app';

describe('isAllowedBridgeOrigin', () => {
  it.each([
    'https://www.moyeo.app',
    'https://www.moyeo.app/',
    'https://www.moyeo.app/home',
    'https://www.moyeo.app/invite?code=abc',
    'HTTPS://WWW.moyeo.app/home',
  ])('같은 origin인 %s는 true를 반환한다', (messageUrl) => {
    expect(isAllowedBridgeOrigin(messageUrl, ALLOWED_URL)).toBe(true);
  });

  it.each([
    'https://evil.example/',
    'http://www.moyeo.app/',
    'https://moyeo.app/',
    'https://dev.moyeo.app/',
    'https://www.moyeo.app.evil.example/',
    'https://www.moyeo.app@evil.example/',
    'https://www.moyeo.app:8443/',
    'https://kauth.kakao.com/oauth/authorize',
    'about:blank',
    'not a url',
    '',
  ])('%s는 false를 반환한다', (messageUrl) => {
    expect(isAllowedBridgeOrigin(messageUrl, ALLOWED_URL)).toBe(false);
  });

  it('포트까지 같은 개발 주소는 true를 반환한다', () => {
    expect(isAllowedBridgeOrigin('http://192.168.0.10:3000/home', 'http://192.168.0.10:3000')).toBe(
      true
    );
  });
});
