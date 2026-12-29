'use client';

import type * as React from 'react';

import { PICK_IMAGE_ACCEPT } from '@/shared/bridge';
import { Icon } from '@/shared/ui/icon';
import { ImageCropper } from '@/shared/ui/image-cropper';

import { COVER_IMAGE_ASPECT, useCoverImagePicker } from '../model/use-cover-image-picker';

export interface CoverImageFieldProps {
  /** 보여 줄 사진. 저장된 사진의 주소이거나 방금 고른 data URL이다. 없으면 null. */
  value: string | null;
  /** 새로 자른 사진의 data URL을 받는다. 지우면 null을 받는다. */
  onChange: (dataUrl: string | null) => void;
}

/** 커버 사진 입력. 고르면 자르기 화면을 거치고, 고른 사진은 X로 지울 수 있다. */
export function CoverImageField({ value, onChange }: CoverImageFieldProps): React.JSX.Element {
  const { isPicking, fileInputRef, pick, handleFileChange, cropSource, completeCrop, cancelCrop } =
    useCoverImagePicker(onChange);

  return (
    <div className="flex items-start gap-3">
      <button
        type="button"
        onClick={pick}
        disabled={isPicking}
        className="flex size-20 shrink-0 flex-col items-center justify-center gap-2 rounded-12 border border-neutral-70 px-2 py-4 text-neutral-600"
      >
        <Icon name="camera" size={20} />
        <span className="text-bold-12">사진 추가</span>
      </button>

      {value !== null && (
        <div className="relative size-20 shrink-0">
          {/* 방금 고른 사진은 data URL이라 next/image의 최적화 대상이 아니다. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="선택한 커버 사진" className="size-full rounded-12 object-cover" />
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="커버 사진 삭제"
            className="absolute top-1.5 right-1.5 flex size-[18px] items-center justify-center rounded-full bg-neutral-800 text-neutral-20"
          >
            <Icon name="close" size={12} />
          </button>
        </div>
      )}

      {/*
       * 브라우저에서 사진을 고르는 실제 입력이다. 화면에는 보이지 않고 `사진 추가` 버튼이 대신 연다.
       * 프로그래밍으로 만들어 여는 대신 요소를 계속 두는 이유는, 사용자가 파일 선택창을 그냥 닫았을
       * 때 아무 일도 일어나지 않게 하기 위해서다(취소를 따로 감지할 필요가 없다).
       */}
      <input
        ref={fileInputRef}
        type="file"
        accept={PICK_IMAGE_ACCEPT}
        onChange={handleFileChange}
        className="hidden"
      />

      {cropSource !== null && (
        <ImageCropper
          imageSrc={cropSource}
          aspect={COVER_IMAGE_ASPECT}
          shape="rect"
          onCancel={cancelCrop}
          onComplete={(area) => void completeCrop(area)}
        />
      )}
    </div>
  );
}
