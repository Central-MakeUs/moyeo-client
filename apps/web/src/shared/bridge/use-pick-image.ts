'use client';

import * as React from 'react';

import { normalizeCoverImage } from '@/shared/lib/normalize-cover-image';

import { isNativeContext } from './native-context';
import { requestPickImage } from './request-pick-image';

/** 서버가 받는 이미지 형식. */
const SUPPORTED_TYPES: readonly string[] = ['image/jpeg', 'image/png'];

/** 브라우저 파일 선택창에 노출할 형식. */
export const PICK_IMAGE_ACCEPT = SUPPORTED_TYPES.join(',');

/**
 * 사진을 고르지 못한 이유. 사용자가 할 수 있는 일이 저마다 달라 구분한다.
 *
 * - `denied`: 사진 접근 권한이 없다. 다시 눌러도 소용없다.
 * - `pickFailed`: 앨범을 열지 못했거나 네이티브 응답이 오지 않았다. 재시도가 의미 있다.
 * - `decodeFailed`: 사진을 읽지 못했다(손상·미지원 코덱). 다른 사진을 골라야 한다.
 * - `unsupportedType`: accept를 우회해 다른 형식을 골랐다.
 */
export type PickImageErrorReason = 'denied' | 'pickFailed' | 'decodeFailed' | 'unsupportedType';

export interface UsePickImageParams {
  /** 긴 변 1440px 이하로 줄인 JPEG data URL을 받는다. */
  onPick: (dataUrl: string) => void;
  /** 사용자가 스스로 취소한 경우에는 불리지 않는다. */
  onError: (reason: PickImageErrorReason) => void;
}

export interface UsePickImageResult {
  /** 사진을 고르거나 변환하는 중. 버튼을 잠가 중복 실행을 막는다. */
  isPicking: boolean;
  /** 브라우저 경로에서 쓰는 숨은 파일 입력에 연결한다. */
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  /** 실행 환경에 따라 네이티브 앨범이나 파일 선택창을 연다. */
  pick: () => void;
  /** 숨은 파일 입력의 change 핸들러. */
  handleFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

/**
 * 사진 한 장을 고른다.
 *
 * 모여는 앱(WebView)과 브라우저 양쪽에서 쓰이므로 사진을 고르는 경로가 두 개다.
 *
 * - 앱: 네이티브 브리지. WebView 안에서도 `<input type="file">`로 앨범을 열 수는 있지만,
 *   그 경로는 iOS가 권한 없이 동작하는 시스템 피커를 띄워 화면 명세가 요구하는 사진 접근
 *   권한 팝업이 뜨지 않는다.
 * - 브라우저: 숨겨 둔 `<input type="file">`. 프로그래밍으로 파일 선택창을 여닫을 때 생기는
 *   "취소를 감지할 수 없다"는 문제를, 실제 입력 요소를 두고 change만 받는 방식으로 피한다.
 *
 * 어느 경로로 고르든 결과는 같은 형태의 data URL이다.
 */
export function usePickImage({ onPick, onError }: UsePickImageParams): UsePickImageResult {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isPicking, setIsPicking] = React.useState(false);

  const pickWithNative = async () => {
    setIsPicking(true);

    try {
      const result = await requestPickImage();

      // 네이티브가 이미 같은 기준으로 줄여서 보낸다. 웹에서 한 번 더 줄일 필요가 없다.
      if (result.state === 'success') {
        onPick(result.image.dataUrl);
        return;
      }

      // 사용자가 앨범을 스스로 닫은 경우다. 알릴 것이 없다.
      if (result.state === 'cancelled') return;

      onError(result.state === 'denied' ? 'denied' : 'pickFailed');
    } catch {
      // 브리지 부재나 응답 지연. 앨범을 열지 못한 것이므로 재시도가 의미 있다.
      onError('pickFailed');
    } finally {
      setIsPicking(false);
    }
  };

  const applyFile = async (file: File) => {
    // 파일 선택창은 accept를 강제하지 않는다. 형식 필터를 `모든 파일`로 바꿔 고를 수 있다.
    // 빈 문자열은 브라우저가 형식을 판별하지 못한 경우라, 막지 않고 디코딩에 맡긴다.
    if (file.type !== '' && !SUPPORTED_TYPES.includes(file.type)) {
      onError('unsupportedType');
      return;
    }

    setIsPicking(true);

    try {
      onPick(await normalizeCoverImage(file));
    } catch {
      // 파일은 받았지만 이미지로 읽지 못했다. 같은 사진으로 다시 눌러도 결과가 같다.
      onError('decodeFailed');
    } finally {
      setIsPicking(false);
    }
  };

  const pick = () => {
    if (isPicking) return;

    if (isNativeContext()) {
      void pickWithNative();
      return;
    }

    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    // 지웠다가 같은 사진을 다시 고르면 값이 바뀌지 않아 change가 오지 않는다. 매번 비워 둔다.
    event.target.value = '';

    if (file === undefined) return;

    void applyFile(file);
  };

  return { isPicking, fileInputRef, pick, handleFileChange };
}
