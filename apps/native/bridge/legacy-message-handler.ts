import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

import type {
  BackResultState,
  NativeToWebMessage,
  PickImageResult,
  SocialLoginResult,
  StatusBarStyle,
  WebToNativeMessage,
} from '@repo/types';

import { requestSocialLogin, SUPPORTED_SOCIAL_LOGIN_FEATURES } from '../utils/social-login';
import { pickCoverImage } from './pick-cover-image';

/** SecureStore 키. 알파벳·숫자와 `.`, `-`, `_`만 쓸 수 있다. */
const ACCESS_TOKEN_KEY = 'moyeo.session.accessToken';

/** 웹이 보내는 세기 → Expo 임팩트 스타일. */
const IMPACT_STYLE = {
  light: Haptics.ImpactFeedbackStyle.Light,
  medium: Haptics.ImpactFeedbackStyle.Medium,
  heavy: Haptics.ImpactFeedbackStyle.Heavy,
} as const;

export interface LegacyMessageHandlerOptions {
  postMessageToWeb: (message: NativeToWebMessage) => void;
  /**
   * 웹이 보낸 뒤로가기 처리 결과. 기다리던 요청의 응답인지는 받는 쪽이 `requestId`로 대조한다
   * — 타임아웃으로 이미 끝난 요청의 늦은 응답이 다음 뒤로가기를 건드리면 안 된다.
   */
  onBackResult: (requestId: string, state: BackResultState) => void;
  onStatusBarStyleChange: (style: StatusBarStyle) => void;
}

/**
 * `{ type, requestId?, payload? }` 형식의 기존 메시지를 처리한다.
 *
 * 이미 배포된 앱과 웹이 함께 쓰는 계약이라 메시지 이름과 형식을 바꾸지 않는다.
 * 형식이 깨진 메시지와 모르는 `type`은 응답 없이 무시한다.
 */
export function createLegacyMessageHandler({
  postMessageToWeb,
  onBackResult,
  onStatusBarStyleChange,
}: LegacyMessageHandlerOptions): (raw: string) => Promise<void> {
  /**
   * 웹이 READY를 보내면 보관 중인 토큰으로 답한다.
   * 토큰이 없거나 읽기에 실패하면 AUTH_NONE을 보낸다 — 답을 안 보내면 웹은 타임아웃까지 기다린다.
   */
  async function sendStoredToken(): Promise<void> {
    try {
      const token = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
      postMessageToWeb(token ? { type: 'AUTH_TOKEN', payload: { token } } : { type: 'AUTH_NONE' });
    } catch {
      postMessageToWeb({ type: 'AUTH_NONE' });
    }
  }

  return async function handleLegacyMessage(raw: string): Promise<void> {
    let message: WebToNativeMessage;
    try {
      message = JSON.parse(raw) as WebToNativeMessage;
    } catch {
      return;
    }

    switch (message.type) {
      case 'READY':
        await sendStoredToken();
        return;

      case 'AUTH_SIGNED_IN':
        try {
          await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, message.payload.token);
        } catch {
          // 저장 실패해도 웹은 자체 저장소로 세션을 유지한다.
          // (iOS는 2KB를 넘는 값을 거부할 수 있어 긴 토큰이 여기로 떨어질 수 있다)
        }
        return;

      // 시간표 롱프레스처럼 "지금부터 모드가 바뀐다"를 알리는 촉각 신호.
      // 기기가 지원하지 않거나 시스템 설정으로 꺼져 있으면 조용히 실패한다.
      case 'HAPTIC_FEEDBACK':
        try {
          await Haptics.impactAsync(IMPACT_STYLE[message.payload.style]);
        } catch {
          // 햅틱은 보조 피드백이라 실패해도 흐름을 막지 않는다.
        }
        return;

      case 'AUTH_SIGNED_OUT':
        try {
          await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
        } catch {
          // no-op
        }
        return;

      case 'SHARE_SMS': {
        // body 구분자가 플랫폼마다 다르다 — iOS는 `&`, Android는 `?`.
        const separator = Platform.OS === 'ios' ? '&' : '?';
        const url = `sms:${separator}body=${encodeURIComponent(message.payload.message)}`;

        // 메시지 앱이 없거나(시뮬레이터) 사용자가 취소해도 앱이 죽지 않게 삼킨다. - TODO 알림이 필요하면 이 부분은 수정 필요
        Linking.openURL(url).catch((error) => {
          console.warn('Failed to open SMS app', error);
        });
        return;
      }
      case 'COPY_TO_CLIPBOARD': {
        // requestId는 요청에 실려 온 값을 그대로 돌려준다 (웹이 자기 요청의 결과만 받도록)
        const { requestId } = message;

        try {
          const copied = await Clipboard.setStringAsync(message.payload.text);

          postMessageToWeb({
            type: 'COPY_RESULT',
            requestId,
            payload: {
              state: copied ? 'success' : 'error',
            },
          });
        } catch (error) {
          // 웹에는 성공/실패만 알린다. 원인은 dev 빌드 로그로 남긴다.
          console.warn('Failed to copy to clipboard', error);

          postMessageToWeb({
            type: 'COPY_RESULT',
            requestId,
            payload: {
              state: 'error',
            },
          });
        }

        return;
      }

      case 'PICK_IMAGE': {
        // requestId는 요청에 실려 온 값을 그대로 돌려준다 (웹이 자기 요청의 결과만 받도록)
        const { requestId } = message;

        let payload: PickImageResult;
        try {
          payload = await pickCoverImage();
        } catch (error) {
          // 웹에는 실패했다는 것만 알린다. 원인은 dev 빌드 로그로 남긴다.
          console.warn('Failed to pick cover image', error);
          payload = { state: 'error' };
        }

        postMessageToWeb({ type: 'PICK_IMAGE_RESULT', requestId, payload });
        return;
      }

      // 웹이 "이 바이너리가 무엇을 할 수 있는지" 묻는다.
      //
      // 웹은 즉시 배포되지만 이 앱은 스토어 심사와 사용자 업데이트를 거쳐 늦게 도착하므로,
      // 신버전 웹이 구버전 바이너리를 만나는 상황이 상시 존재한다. 이 메시지를 모르는
      // 구버전은 아래 default로 떨어져 응답하지 않고, 웹은 그 타임아웃을 미지원으로 읽는다.
      case 'CAPABILITIES': {
        postMessageToWeb({
          type: 'CAPABILITIES_RESULT',
          requestId: message.requestId,
          payload: { features: SUPPORTED_SOCIAL_LOGIN_FEATURES },
        });
        return;
      }

      case 'SOCIAL_LOGIN': {
        // requestId는 요청에 실려 온 값을 그대로 돌려준다 (웹이 자기 요청의 결과만 받도록)
        const { requestId } = message;

        let payload: SocialLoginResult;
        try {
          payload = await requestSocialLogin(message.payload.provider, message.payload.nonce);
        } catch (error) {
          // requestSocialLogin이 자체적으로 실패를 흡수하지만, SDK가 동기적으로 던지는
          // 경우까지 막아 웹이 타임아웃까지 대기하지 않게 한다.
          console.warn('Social login failed', error);
          payload = { state: 'error' };
        }

        postMessageToWeb({ type: 'SOCIAL_LOGIN_RESULT', requestId, payload });
        return;
      }

      case 'BACK_RESULT':
        onBackResult(message.requestId, message.payload.state);
        return;

      case 'STATUS_BAR_STYLE':
        onStatusBarStyleChange(message.payload.style);
        return;

      default:
        return;
    }
  };
}
