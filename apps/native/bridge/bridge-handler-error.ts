import type { BridgeErrorCode } from '@repo/types';

/**
 * 봉투 요청 핸들러가 의도한 실패 코드를 웹에 전달할 때 던진다.
 * 이 클래스가 아닌 예외는 브릿지가 `NATIVE_ERROR`로 응답한다.
 */
export class BridgeHandlerError extends Error {
  readonly code: BridgeErrorCode;

  constructor(code: BridgeErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'BridgeHandlerError';
    this.code = code;
  }
}
