import { describe, expect, it } from 'vitest';

import { parseBridgeMessage } from './envelope';
import { isNativeUserAgent } from './user-agent';

describe('parseBridgeMessage', () => {
  it('event 봉투는 kind·type·payload를 그대로 반환한다', () => {
    expect(parseBridgeMessage('{"kind":"event","type":"SOMETHING","payload":{"a":1}}')).toEqual({
      kind: 'event',
      type: 'SOMETHING',
      payload: { a: 1 },
    });
  });

  it('성공 response 봉투는 ok: true와 result를 반환한다', () => {
    expect(
      parseBridgeMessage('{"kind":"response","id":"r1","ok":true,"result":{"platform":"ios"}}')
    ).toEqual({ kind: 'response', id: 'r1', ok: true, result: { platform: 'ios' } });
  });

  it('실패 response 봉투는 알려진 code일 때만 반환한다', () => {
    expect(
      parseBridgeMessage('{"kind":"response","id":"r1","ok":false,"error":{"code":"CANCELLED"}}')
    ).toEqual({ kind: 'response', id: 'r1', ok: false, error: { code: 'CANCELLED' } });

    expect(
      parseBridgeMessage('{"kind":"response","id":"r1","ok":false,"error":{"code":"NOPE"}}')
    ).toBeNull();
  });

  it('request 봉투는 id·type·payload를 반환한다', () => {
    expect(
      parseBridgeMessage('{"kind":"request","id":"r1","type":"APP_INFO","payload":{}}')
    ).toEqual({ kind: 'request', id: 'r1', type: 'APP_INFO', payload: {} });
  });

  // 1.0.2 이하 앱·웹이 주고받는 기존 메시지는 봉투가 아니어야 기존 경로로 넘어간다.
  it.each([
    '{"type":"READY"}',
    '{"type":"AUTH_TOKEN","payload":{"token":"t"}}',
    '{"type":"BACK_PRESSED","requestId":"back-1"}',
    '{"type":"BACK_RESULT","requestId":"back-1","payload":{"state":"handled"}}',
  ])('기존 메시지 %s는 null을 반환한다', (raw) => {
    expect(parseBridgeMessage(raw)).toBeNull();
  });

  it.each(['not json', '"string"', 'null', '{"kind":"response"}', '{"kind":"other","id":"x"}'])(
    '봉투가 아닌 %s는 null을 반환한다',
    (raw) => {
      expect(parseBridgeMessage(raw)).toBeNull();
    }
  );
});

describe('isNativeUserAgent', () => {
  it('MoyeoNative/ 가 들어 있으면 true를 반환한다', () => {
    expect(
      isNativeUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) MoyeoNative/1.0.3')
    ).toBe(true);
  });

  it('브라우저나 1.0.2 이하 앱의 UA면 false를 반환한다', () => {
    expect(isNativeUserAgent('Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36')).toBe(false);
  });
});
