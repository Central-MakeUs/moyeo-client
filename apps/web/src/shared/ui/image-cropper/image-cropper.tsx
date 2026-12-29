'use client';

import * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import Cropper from 'react-easy-crop';

import { useLightStatusBar } from '@/shared/bridge';
import type { PixelArea } from '@/shared/lib/image-crop';
import { Button } from '@/shared/ui/button';
import { Dialog, DialogPortal, DialogTitle } from '@/shared/ui/dialog';

const MAX_ZOOM = 3;

export interface ImageCropperProps {
  imageSrc: string;
  /** 자르기 틀의 비율(가로 ÷ 세로). 예: 360×216 → 5 / 3, 정사각형 → 1 */
  aspect: number;
  /** 틀의 모양. `round`여도 결과물은 사각형이다. */
  shape: 'rect' | 'round';
  onCancel: () => void;
  onComplete: (area: PixelArea) => void;
}

/**
 * 고정된 틀 안에서 사진을 옮기고 확대해 자를 영역을 고르는 전체 화면.
 *
 * 영역만 알려 주고 사진은 만들지 않는다. 결과물은 호출부가 `cropImage`로 만든다.
 */
export function ImageCropper({
  imageSrc,
  aspect,
  shape,
  onCancel,
  onComplete,
}: ImageCropperProps): React.JSX.Element {
  // 검은 배경이 상태바 뒤까지 이어진다.
  useLightStatusBar(true);

  const [position, setPosition] = React.useState({ x: 0, y: 0 });
  const [zoom, setZoom] = React.useState(1);
  const [area, setArea] = React.useState<PixelArea | null>(null);

  const handleComplete = () => {
    if (area !== null) {
      onComplete(area);
    }
  };

  return (
    <Dialog open onOpenChange={onCancel}>
      <DialogPortal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          // 기본값대로 두면 첫 버튼인 `취소`에 포커스가 가서 강조돼 보인다.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          // 넓은 화면에서는 앱 폭 바깥이 남는다. 거기를 눌렀다고 맞추던 사진을 버리지 않는다.
          onInteractOutside={(event) => event.preventDefault()}
          className="pointer-events-auto fixed inset-0 z-50 flex flex-col bg-black pt-(--safe-area-top) outline-none"
        >
          <DialogTitle className="sr-only">사진 자르기</DialogTitle>
          <div className="relative flex-1">
            <Cropper
              image={imageSrc}
              crop={position}
              zoom={zoom}
              maxZoom={MAX_ZOOM}
              aspect={aspect}
              cropShape={shape}
              showGrid={false}
              onCropChange={setPosition}
              onZoomChange={setZoom}
              onCropAreaChange={(_percentages, pixels) => setArea(pixels)}
              cropperProps={{ role: 'group', 'aria-label': '사진 자르기 영역' }}
            />
          </div>
          <div className="flex gap-2 px-5 pt-5 pb-11">
            <Button variant="outline" className="flex-1" onClick={onCancel}>
              취소
            </Button>
            <Button className="flex-1" disabled={area === null} onClick={handleComplete}>
              완료
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
