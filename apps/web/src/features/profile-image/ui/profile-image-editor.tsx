'use client';

import * as React from 'react';

import { dataUrlToBlob } from '@/shared/lib/data-url';
import { cropImage, type PixelArea } from '@/shared/lib/image-crop';
import { PICK_IMAGE_ACCEPT, usePickImage, type PickImageErrorReason } from '@/shared/bridge';
import { Avatar, toast } from '@/shared/ui';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { Icon } from '@/shared/ui/icon';
import { ImageCropper } from '@/shared/ui/image-cropper';

import { useProfileImage } from '../api/use-profile-image';
import { useRemoveProfileImage } from '../api/use-remove-profile-image';
import { useUploadProfileImage } from '../api/use-upload-profile-image';

const PROFILE_IMAGE_ASPECT = 1;

/** 아바타가 84px이라 고해상도 화면에서도 충분하다. 마이페이지에 들어올 때마다 받으므로 작게 둔다. */
const PROFILE_IMAGE_OUTPUT = { maxEdge: 720, quality: 0.85 };

const ERROR_MESSAGES: Record<PickImageErrorReason, string> = {
  denied: '사진 접근을 허용하면 프로필 사진을 등록할 수 있어요',
  pickFailed: '사진을 불러오지 못했어요. 잠시 후 다시 시도해주세요',
  decodeFailed: '사진을 등록하지 못했어요. 다른 사진을 선택해주세요',
  unsupportedType: 'JPG, PNG 사진만 등록할 수 있어요',
};

function notifyError(reason: PickImageErrorReason): void {
  toast.add({ description: ERROR_MESSAGES[reason] });
}

/** 프로필 사진을 보여 주고, 카메라 버튼의 메뉴에서 새 사진이나 기본 이미지로 바꾼다. */
export function ProfileImageEditor(): React.JSX.Element {
  const { imageUrl, isLoading } = useProfileImage();
  const { upload, isUploading } = useUploadProfileImage();
  const { remove, isRemoving } = useRemoveProfileImage();
  const [cropSource, setCropSource] = React.useState<string | null>(null);
  const { isPicking, fileInputRef, pick, handleFileChange } = usePickImage({
    onPick: setCropSource,
    onError: notifyError,
  });

  const handleCropComplete = async (source: string, area: PixelArea) => {
    setCropSource(null);

    let image: Blob;
    try {
      image = dataUrlToBlob(await cropImage(source, area, PROFILE_IMAGE_OUTPUT));
    } catch {
      notifyError('decodeFailed');
      return;
    }

    await upload(image);
  };

  return (
    <div className="relative flex">
      <Avatar
        size={84}
        imageUrl={imageUrl ?? undefined}
        isLoading={isLoading}
        alt="프로필 사진"
        className="border-2"
      />
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="프로필 사진 변경"
          disabled={isPicking || isUploading || isRemoving}
          // 보이는 크기는 작게 두고 누르는 영역만 넓힌다.
          className="absolute right-0 bottom-0 size-6 rounded-full text-neutral-400 after:absolute after:-inset-2.5 disabled:text-neutral-70"
        >
          <Icon name="add-profile" size={24} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center">
          <DropdownMenuItem onSelect={pick}>앨범에서 선택</DropdownMenuItem>
          {imageUrl !== null && (
            <DropdownMenuItem onSelect={remove}>기본 이미지로 변경</DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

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
          aspect={PROFILE_IMAGE_ASPECT}
          shape="round"
          onCancel={() => setCropSource(null)}
          onComplete={(area) => void handleCropComplete(cropSource, area)}
        />
      )}
    </div>
  );
}
