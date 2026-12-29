/**
 * 봉투 프로토콜로 웹이 보낼 수 있는 요청과 네이티브 응답의 payload 계약.
 *
 * 웹과 앱은 서로 다른 시점에 배포된다. 기존 요청의 응답 형태를 바꿔야 하면 새 `type`을
 * 추가한다. 구버전 앱이 모르는 `type`은 `UNSUPPORTED`로 응답한다.
 *
 * 1.0.2 이하 앱이 쓰는 기존 메시지(`bridge.ts`)는 이 계약에 넣지 않는다. 구버전이 사라질 때까지
 * 그대로 둔다 (docs/work/REF-299-bridge/plan.md 단계 3).
 */
export interface BridgeContracts {
  APP_INFO: {
    request: Record<string, never>;
    result: { platform: 'ios' | 'android'; appVersion: string };
  };
}

export type BridgeRequestType = keyof BridgeContracts;
export type BridgeRequestPayload<T extends BridgeRequestType> = BridgeContracts[T]['request'];
export type BridgeResult<T extends BridgeRequestType> = BridgeContracts[T]['result'];
