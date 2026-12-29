import { isNativeUserAgent } from '@repo/types';

/**
 * 봉투 요청을 받을 수 있는 앱(UA 마커가 있는 앱) 안에서 실행 중인지 확인한다.
 *
 * 1.0.2 이하 앱은 마커가 없어 `false`다. 그 앱에서도 레거시 메시지는 쓸 수 있으므로,
 * 레거시 기능의 앱 판별은 `isNativeContext`를 쓴다.
 */
export function isNativeApp(): boolean {
  return typeof navigator !== 'undefined' && isNativeUserAgent(navigator.userAgent);
}
