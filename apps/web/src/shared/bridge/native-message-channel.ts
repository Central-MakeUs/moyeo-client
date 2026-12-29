import { parseBridgeMessage, type BridgeResponse } from '@repo/types';

type ResponseListener = (response: BridgeResponse) => void;

const responseListeners = new Set<ResponseListener>();
let isListening = false;

/**
 * `message` 이벤트 중 봉투 응답만 골라 리스너에 전달한다.
 *
 * 레거시 메시지(`AUTH_TOKEN`·`BACK_PRESSED` 등)도 같은 이벤트로 계속 오므로, 봉투가 아니면
 * 경고 없이 무시한다. 그 메시지는 `subscribeNativeMessage`가 처리한다.
 * 이벤트 봉투는 아직 계약이 없어 받지 않는다. 첫 이벤트를 추가할 때 여기서 나눈다.
 */
function handleMessage(event: Event) {
  const { data } = event as MessageEvent<unknown>;
  if (typeof data !== 'string') {
    return;
  }

  const message = parseBridgeMessage(data);
  if (message?.kind !== 'response') {
    return;
  }

  responseListeners.forEach((listener) => listener(message));
}

// Android는 document로 bubbles: false 이벤트를 보낸다. window 캡처 단계에서만 두 플랫폼을
// 모두 받는다 (`subscribeNativeMessage`와 같은 이유).
function ensureListening() {
  if (isListening) {
    return;
  }
  window.addEventListener('message', handleMessage, true);
  isListening = true;
}

export function onNativeResponse(listener: ResponseListener): () => void {
  ensureListening();
  responseListeners.add(listener);
  return () => {
    responseListeners.delete(listener);
  };
}

/** 테스트 사이에 리스너와 DOM 이벤트 구독을 비운다. */
export function resetNativeMessageChannelForTest(): void {
  window.removeEventListener('message', handleMessage, true);
  responseListeners.clear();
  isListening = false;
}
