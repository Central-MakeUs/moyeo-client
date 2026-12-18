// 이 패키지는 웹과 React Native가 같이 쓴다. 환경마다 URL 객체 동작이 달라 문자열에서 origin을 읽는다.
const ORIGIN_PATTERN = /^(https?):\/\/([^/?#]+)/i;

function readOrigin(url: string): string | null {
  const match = ORIGIN_PATTERN.exec(url);

  return match ? `${match[1]}://${match[2]}`.toLowerCase() : null;
}

/**
 * 메시지를 보낸 페이지가 앱이 불러온 웹과 같은 origin인지 판별한다.
 *
 * 기존 메시지 `READY`의 응답에 로그인 토큰이 실리므로, WebView가 외부 페이지(소셜 로그인 등)로
 * 이동한 상태에서 온 메시지를 처리하면 안 된다. 읽을 수 없는 주소는 허용하지 않는다.
 */
export function isAllowedBridgeOrigin(messageUrl: string, allowedUrl: string): boolean {
  const messageOrigin = readOrigin(messageUrl);

  return messageOrigin !== null && messageOrigin === readOrigin(allowedUrl);
}
