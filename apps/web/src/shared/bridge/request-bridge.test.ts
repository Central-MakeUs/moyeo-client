import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

import { BridgeError } from './bridge-error';
import { requestBridge, resetBridgeForTest } from './request-bridge';

type PostMessageMock = Mock<(message: string) => void>;

const originalUserAgent = navigator.userAgent;

function stubUserAgent(userAgent: string) {
  Object.defineProperty(navigator, 'userAgent', { configurable: true, value: userAgent });
}

/** 네이티브가 보내는 메시지를 흉내낸다. iOS 경로(window dispatch)를 쓴다. */
function dispatchFromNative(data: string) {
  window.dispatchEvent(new MessageEvent('message', { data }));
}

function respondFromNative(id: string, result: unknown) {
  dispatchFromNative(JSON.stringify({ kind: 'response', id, ok: true, result }));
}

function failFromNative(id: string, code: string, message?: string) {
  dispatchFromNative(JSON.stringify({ kind: 'response', id, ok: false, error: { code, message } }));
}

function readLastRequest(postMessage: PostMessageMock) {
  const [raw] = postMessage.mock.lastCall as [string];
  return JSON.parse(raw) as { kind: string; id: string; type: string; payload: unknown };
}

describe('requestBridge', () => {
  let postMessage: PostMessageMock;

  beforeEach(() => {
    postMessage = vi.fn<(message: string) => void>();
    window.ReactNativeWebView = { postMessage };
    stubUserAgent('Mozilla/5.0 (Linux; Android 14) MoyeoNative/1.0.3');
  });

  afterEach(() => {
    resetBridgeForTest();
    delete window.ReactNativeWebView;
    stubUserAgent(originalUserAgent);
    vi.useRealTimers();
  });

  it('request 봉투를 보내고 같은 id의 응답으로 resolve한다', async () => {
    const pending = requestBridge('APP_INFO', {});

    const request = readLastRequest(postMessage);
    expect(request).toMatchObject({ kind: 'request', type: 'APP_INFO', payload: {} });

    respondFromNative(request.id, { platform: 'android', appVersion: '1.0.3' });

    await expect(pending).resolves.toEqual({ platform: 'android', appVersion: '1.0.3' });
  });

  it('두 요청의 응답이 뒤바뀐 순서로 와도 각자의 id로 짝지어진다', async () => {
    const first = requestBridge('APP_INFO', {});
    const firstId = readLastRequest(postMessage).id;
    const second = requestBridge('APP_INFO', {});
    const secondId = readLastRequest(postMessage).id;

    respondFromNative(secondId, { platform: 'ios', appVersion: '2' });
    respondFromNative(firstId, { platform: 'ios', appVersion: '1' });

    await expect(first).resolves.toMatchObject({ appVersion: '1' });
    await expect(second).resolves.toMatchObject({ appVersion: '2' });
  });

  it('실패 봉투를 받으면 그 code와 message를 가진 BridgeError로 reject한다', async () => {
    const pending = requestBridge('APP_INFO', {});

    failFromNative(readLastRequest(postMessage).id, 'UNSUPPORTED', 'unknown type');

    const error = await pending.catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(BridgeError);
    expect(error).toMatchObject({ code: 'UNSUPPORTED', message: 'unknown type' });
  });

  it('timeoutMs 안에 응답이 없으면 TIMEOUT으로 reject한다', async () => {
    vi.useFakeTimers();
    const pending = requestBridge('APP_INFO', {}, { timeoutMs: 50 });

    vi.advanceTimersByTime(50);

    await expect(pending).rejects.toMatchObject({ name: 'BridgeError', code: 'TIMEOUT' });
  });

  it('UA 마커가 없는 앱이면 보내지 않고 UNAVAILABLE로 reject한다', async () => {
    stubUserAgent('Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile');

    await expect(requestBridge('APP_INFO', {})).rejects.toMatchObject({ code: 'UNAVAILABLE' });
    expect(postMessage).not.toHaveBeenCalled();
  });

  it('레거시 메시지·깨진 JSON·모르는 id는 대기 중인 요청에 영향을 주지 않는다', async () => {
    const settled = vi.fn();
    const pending = requestBridge('APP_INFO', {});
    pending.then(settled, settled);
    const { id } = readLastRequest(postMessage);

    dispatchFromNative(JSON.stringify({ type: 'AUTH_TOKEN', payload: { token: 't' } }));
    dispatchFromNative('not json');
    respondFromNative('unknown', {});
    await Promise.resolve();

    expect(settled).not.toHaveBeenCalled();

    respondFromNative(id, { platform: 'ios', appVersion: '1.0.3' });
    await expect(pending).resolves.toMatchObject({ platform: 'ios' });
  });
});
