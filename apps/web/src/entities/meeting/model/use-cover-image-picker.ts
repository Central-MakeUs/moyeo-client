'use client';

import * as React from 'react';

import { cropImage, type PixelArea } from '@/shared/lib/image-crop';
import { COVER_JPEG_QUALITY, COVER_MAX_EDGE } from '@/shared/lib/normalize-cover-image';
import { usePickImage, type PickImageErrorReason, type UsePickImageResult } from '@/shared/bridge';
import { toast } from '@/shared/ui';

/** 안내가 겹쳐 쌓이지 않도록 커버 사진 관련 토스트는 한 자리를 공유한다. */
const COVER_TOAST_ID = 'meeting-cover';
const COVER_TOAST_TIMEOUT_MS = 3000;

/**
 * 실패 사유별 안내 문구.
 *
 * 커버 사진은 선택 입력이라 어느 경우에도 흐름을 막지 않는다. 설정 화면으로 보내지도 않는다 —
 * 사진 없이 계속 진행하는 편이 자연스럽고, 다시 시도하려면 사용자가 스스로 설정을 열면 된다.
 */
const ERROR_MESSAGES: Record<PickImageErrorReason, string> = {
  denied: '사진 접근을 허용하면 커버 사진을 등록할 수 있어요',
  pickFailed: '사진을 불러오지 못했어요. 잠시 후 다시 시도해주세요',
  decodeFailed: '사진을 등록하지 못했어요. 다른 사진을 선택해주세요',
  unsupportedType: 'JPG, PNG 사진만 등록할 수 있어요',
};

/** 대표 사진을 자르는 비율(가로 ÷ 세로). 홈 카드·만들기 미리보기와 가장 가까운 값이다. */
export const COVER_IMAGE_ASPECT = 5 / 3;

export interface UseCoverImagePickerResult extends UsePickImageResult {
  /** 자르기를 기다리는 사진(data URL). 있으면 자르기 화면을 띄운다. */
  cropSource: string | null;
  /** 고른 영역으로 잘라 알린다. */
  completeCrop: (area: PixelArea) => Promise<void>;
  /** 자르지 않고 닫는다. 이전에 고른 사진은 그대로 남는다. */
  cancelCrop: () => void;
}

function notifyError(reason: PickImageErrorReason): void {
  toast.add({
    id: COVER_TOAST_ID,
    description: ERROR_MESSAGES[reason],
    timeout: COVER_TOAST_TIMEOUT_MS,
  });
}

/** 커버 사진을 골라 자른다. 자른 사진은 data URL로 알린다. */
export function useCoverImagePicker(
  onCropped: (dataUrl: string) => void
): UseCoverImagePickerResult {
  const [cropSource, setCropSource] = React.useState<string | null>(null);
  const picker = usePickImage({ onPick: setCropSource, onError: notifyError });

  const completeCrop = async (area: PixelArea) => {
    if (cropSource === null) return;

    setCropSource(null);

    try {
      onCropped(
        await cropImage(cropSource, area, { maxEdge: COVER_MAX_EDGE, quality: COVER_JPEG_QUALITY })
      );
    } catch {
      notifyError('decodeFailed');
    }
  };

  return {
    ...picker,
    cropSource,
    completeCrop,
    cancelCrop: () => setCropSource(null),
  };
}
