import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { PixelArea } from '@/shared/lib/image-crop';
import { runBackHandlers } from '@/shared/lib/back-handler';

import { ImageCropper } from './image-cropper';

interface FakeCropperProps {
  cropperProps?: React.HTMLAttributes<HTMLDivElement>;
  onCropAreaChange?: (percentages: PixelArea, pixels: PixelArea) => void;
}

const library = vi.hoisted(() => ({ props: null as unknown }));

/** jsdom은 사진을 불러오지도 크기를 재지도 않아, 라이브러리가 영역을 알려 주는 순간을 직접 일으킨다. */
vi.mock('react-easy-crop', () => ({
  default: (props: FakeCropperProps) => {
    library.props = props;
    return <div {...props.cropperProps} />;
  },
}));

const AREA: PixelArea = { x: 12, y: 34, width: 1000, height: 600 };

function reportCropArea(): void {
  act(() => {
    (library.props as FakeCropperProps).onCropAreaChange?.(
      { x: 1, y: 2, width: 50, height: 50 },
      AREA
    );
  });
}

describe('ImageCropper', () => {
  const onCancel = vi.fn();
  const onComplete = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    library.props = null;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function renderCropper(): void {
    render(
      <ImageCropper
        imageSrc="data:image/jpeg;base64,AAAA"
        aspect={5 / 3}
        shape="rect"
        onCancel={onCancel}
        onComplete={onComplete}
      />
    );
  }

  it('렌더하면 취소·완료 버튼과 사진 자르기 영역이 보인다', () => {
    renderCropper();

    expect(screen.getByRole('button', { name: '취소' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '완료' })).toBeInTheDocument();
    expect(screen.getByLabelText('사진 자르기 영역')).toBeInTheDocument();
  });

  it('완료를 누르면 자른 영역의 픽셀 좌표로 onComplete가 1회 호출된다', async () => {
    renderCropper();
    reportCropArea();

    await userEvent.click(screen.getByRole('button', { name: '완료' }));

    expect(onComplete).toHaveBeenCalledOnce();
    expect(onComplete).toHaveBeenCalledWith(AREA);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('취소를 누르면 onCancel만 1회 호출된다', async () => {
    renderCropper();
    reportCropArea();

    await userEvent.click(screen.getByRole('button', { name: '취소' }));

    expect(onCancel).toHaveBeenCalledOnce();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('사진이 준비되기 전에는 완료를 누를 수 없다', () => {
    renderCropper();

    expect(screen.getByRole('button', { name: '완료' })).toBeDisabled();

    reportCropArea();

    expect(screen.getByRole('button', { name: '완료' })).toBeEnabled();
  });

  it('네이티브 뒤로가기가 오면 onCancel이 1회 호출된다', () => {
    renderCropper();

    act(() => {
      expect(runBackHandlers()).toBe(true);
    });

    expect(onCancel).toHaveBeenCalledOnce();
  });
});
