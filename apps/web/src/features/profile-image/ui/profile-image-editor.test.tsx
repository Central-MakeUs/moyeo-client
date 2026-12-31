import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PickImageResult } from '@repo/types';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithQuery } from '@/shared/lib/render-with-query';
import { toast } from '@/shared/ui';
import type { ImageCropperProps } from '@/shared/ui/image-cropper';

import { ProfileImageEditor } from './profile-image-editor';

/** `usePickImage`가 안에서 쓰는 모듈이라 배럴이 아니라 원본 모듈을 대신해야 한다. */
const { isNativeContext, requestPickImage } = vi.hoisted(() => ({
  isNativeContext: vi.fn<() => boolean>(),
  requestPickImage: vi.fn<() => Promise<PickImageResult>>(),
}));
vi.mock('@/shared/bridge/native-context', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  isNativeContext,
}));
vi.mock('@/shared/bridge/request-pick-image', () => ({ requestPickImage }));

/** jsdom에는 캔버스가 없다. 축소와 자르기는 결과만 대신 넣는다. */
vi.mock('@/shared/lib/normalize-cover-image', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/lib/normalize-cover-image')>()),
  normalizeCoverImage: vi.fn(),
}));
vi.mock('@/shared/lib/image-crop', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/lib/image-crop')>()),
  cropImage: vi.fn(),
}));
vi.mock('@/shared/ui/image-cropper', () => ({
  ImageCropper: ({ imageSrc, aspect, shape, onCancel, onComplete }: ImageCropperProps) => (
    <div
      role="dialog"
      aria-label="사진 자르기"
      data-src={imageSrc}
      data-aspect={aspect}
      data-shape={shape}
    >
      <button type="button" onClick={onCancel}>
        취소
      </button>
      <button type="button" onClick={() => onComplete(CROP_AREA)}>
        완료
      </button>
    </div>
  ),
}));

const { cropImage } = await import('@/shared/lib/image-crop');
const { normalizeCoverImage } = await import('@/shared/lib/normalize-cover-image');

const PICKED_URL = 'data:image/jpeg;base64,UElDS0VE';
const CROPPED_URL = 'data:image/jpeg;base64,Q1JPUFBFRA==';
const CROP_AREA = { x: 0, y: 0, width: 500, height: 500 };
const PROFILE_IMAGE_PATH = '*/api/users/me/profile-image';
const SKELETON = '[data-slot="skeleton"]';
const DEFAULT_ICON = '[data-slot="avatar-fallback"] [data-slot="icon"]';

/** Radix Avatar는 `window.Image`로 로드를 확인한 뒤에야 img를 그린다. jsdom은 로드하지 않는다. */
class LoadedImage {
  complete = true;
  naturalWidth = 1;
  src = '';
  addEventListener(): void {}
  removeEventListener(): void {}
}

const onPut = vi.fn();
const onDelete = vi.fn();
const server = setupServer();

function mockSavedImage(): void {
  server.use(
    http.get(
      PROFILE_IMAGE_PATH,
      () =>
        new HttpResponse(new Uint8Array([1, 2, 3]).buffer, {
          headers: { 'Content-Type': 'image/jpeg' },
        })
    )
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('Image', LoadedImage);

  let objectUrlCount = 0;
  Object.assign(URL, {
    createObjectURL: vi.fn(() => `blob:${++objectUrlCount}`),
    revokeObjectURL: vi.fn(),
  });

  isNativeContext.mockReturnValue(true);
  requestPickImage.mockResolvedValue({
    state: 'success',
    image: { dataUrl: PICKED_URL },
  });
  vi.mocked(cropImage).mockResolvedValue(CROPPED_URL);

  server.use(
    http.get(PROFILE_IMAGE_PATH, () => new HttpResponse(null, { status: 404 })),
    http.put(PROFILE_IMAGE_PATH, () => {
      onPut();
      return new HttpResponse(null, { status: 204 });
    }),
    http.delete(PROFILE_IMAGE_PATH, () => {
      onDelete();
      return new HttpResponse(null, { status: 204 });
    })
  );
});

afterEach(() => {
  server.resetHandlers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(() => server.close());

const getCameraButton = () => screen.getByRole('button', { name: '프로필 사진 변경' });
const findCropper = () => screen.findByRole('dialog', { name: '사진 자르기' });
const findProfileImage = () => screen.findByRole('img', { name: '프로필 사진' });

async function pickFromAlbum(): Promise<void> {
  await userEvent.click(getCameraButton());
  await userEvent.click(await screen.findByRole('menuitem', { name: '앨범에서 선택' }));
}

async function pickAndComplete(): Promise<void> {
  await pickFromAlbum();
  await findCropper();
  await userEvent.click(screen.getByRole('button', { name: '완료' }));
}

async function resetToDefault(): Promise<void> {
  await userEvent.click(getCameraButton());
  await userEvent.click(await screen.findByRole('menuitem', { name: '기본 이미지로 변경' }));
}

describe('ProfileImageEditor', () => {
  it('등록한 사진이 있으면 아바타에 그 사진이 보인다', async () => {
    mockSavedImage();
    renderWithQuery(<ProfileImageEditor />);

    expect(await findProfileImage()).toHaveAttribute('src', 'blob:1');
  });

  it('사진을 받는 동안 스켈레톤이 보이고 카메라 버튼을 누를 수 있다', () => {
    server.use(http.get(PROFILE_IMAGE_PATH, () => new Promise<never>(() => {})));
    const { container } = renderWithQuery(<ProfileImageEditor />);

    expect(container.querySelector(SKELETON)).toBeInTheDocument();
    expect(container.querySelector(DEFAULT_ICON)).not.toBeInTheDocument();
    expect(getCameraButton()).toBeEnabled();
  });

  it.each([
    ['등록한 사진이 없으면(404)', 404],
    ['조회에 실패하면(500)', 500],
  ])('%s 스켈레톤이 사라지고 기본 아이콘과 카메라 버튼이 보인다', async (_case, status) => {
    server.use(http.get(PROFILE_IMAGE_PATH, () => new HttpResponse(null, { status })));
    const { container } = renderWithQuery(<ProfileImageEditor />);
    expect(container.querySelector(SKELETON)).toBeInTheDocument();

    await waitFor(() => expect(container.querySelector(DEFAULT_ICON)).toBeInTheDocument());

    expect(container.querySelector(SKELETON)).not.toBeInTheDocument();
    expect(getCameraButton()).toBeEnabled();
    expect(screen.queryByRole('img', { name: '프로필 사진' })).not.toBeInTheDocument();
  });

  it('카메라 버튼을 누르면 메뉴만 뜨고, `앨범에서 선택`을 골라야 사진을 고른다', async () => {
    renderWithQuery(<ProfileImageEditor />);

    await userEvent.click(getCameraButton());
    const albumItem = await screen.findByRole('menuitem', { name: '앨범에서 선택' });
    expect(requestPickImage).not.toHaveBeenCalled();

    await userEvent.click(albumItem);
    expect(requestPickImage).toHaveBeenCalledOnce();
  });

  it('브라우저에서 파일을 고르면 1:1 원형 자르기 화면이 뜬다', async () => {
    isNativeContext.mockReturnValue(false);
    vi.mocked(normalizeCoverImage).mockResolvedValue(PICKED_URL);
    const { container } = renderWithQuery(<ProfileImageEditor />);

    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    if (input === null) throw new Error('파일 입력이 없다');
    await userEvent.upload(input, new File(['x'], 'photo.png', { type: 'image/png' }));

    const cropper = await findCropper();
    expect(cropper).toHaveAttribute('data-src', PICKED_URL);
    expect(cropper).toHaveAttribute('data-aspect', '1');
    expect(cropper).toHaveAttribute('data-shape', 'round');
  });

  it('완료하면 자른 JPEG 1장을 올리고 토스트 없이 아바타가 바뀐다', async () => {
    const append = vi.spyOn(FormData.prototype, 'append');
    const addToast = vi.spyOn(toast, 'add');
    mockSavedImage();
    renderWithQuery(<ProfileImageEditor />);
    await findProfileImage();

    await pickAndComplete();

    await waitFor(() =>
      expect(screen.getByRole('img', { name: '프로필 사진' })).toHaveAttribute('src', 'blob:2')
    );
    expect(cropImage).toHaveBeenCalledWith(PICKED_URL, CROP_AREA, { maxEdge: 720, quality: 0.85 });
    expect(onPut).toHaveBeenCalledOnce();
    expect(append).toHaveBeenCalledOnce();
    expect(append).toHaveBeenCalledWith('image', expect.objectContaining({ type: 'image/jpeg' }));
    expect(screen.queryByRole('dialog', { name: '사진 자르기' })).not.toBeInTheDocument();
    expect(addToast).not.toHaveBeenCalled();
  });

  it('취소하면 올리지 않고 아바타가 그대로다', async () => {
    mockSavedImage();
    renderWithQuery(<ProfileImageEditor />);
    await findProfileImage();

    await pickFromAlbum();
    await findCropper();
    await userEvent.click(screen.getByRole('button', { name: '취소' }));

    expect(screen.queryByRole('dialog', { name: '사진 자르기' })).not.toBeInTheDocument();
    expect(onPut).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: '프로필 사진' })).toHaveAttribute('src', 'blob:1');
  });

  it('올리는 중에는 카메라 버튼을 누를 수 없다', async () => {
    let respond: () => void = () => {};
    const pending = new Promise<void>((resolve) => {
      respond = resolve;
    });
    server.use(
      http.put(PROFILE_IMAGE_PATH, async () => {
        await pending;
        return new HttpResponse(null, { status: 204 });
      })
    );
    renderWithQuery(<ProfileImageEditor />);

    await pickAndComplete();

    await waitFor(() => expect(getCameraButton()).toBeDisabled());

    act(() => respond());

    await waitFor(() => expect(getCameraButton()).toBeEnabled());
  });

  it('올리기에 실패하면(413) 안내하고 이전 사진이 남는다', async () => {
    const addToast = vi.spyOn(toast, 'add');
    mockSavedImage();
    server.use(http.put(PROFILE_IMAGE_PATH, () => new HttpResponse(null, { status: 413 })));
    renderWithQuery(<ProfileImageEditor />);
    await findProfileImage();

    await pickAndComplete();

    await waitFor(() =>
      expect(addToast).toHaveBeenCalledWith(
        expect.objectContaining({ description: '프로필 사진 변경에 실패했어요.' })
      )
    );
    expect(screen.getByRole('img', { name: '프로필 사진' })).toHaveAttribute('src', 'blob:1');
  });

  it('사진 접근을 거부하면 안내하고 자르기 화면을 띄우지 않는다', async () => {
    const addToast = vi.spyOn(toast, 'add');
    requestPickImage.mockResolvedValue({ state: 'denied' });
    renderWithQuery(<ProfileImageEditor />);

    await pickFromAlbum();

    await waitFor(() =>
      expect(addToast).toHaveBeenCalledWith(
        expect.objectContaining({
          description: '사진 접근을 허용하면 프로필 사진을 등록할 수 있어요',
        })
      )
    );
    expect(screen.queryByRole('dialog', { name: '사진 자르기' })).not.toBeInTheDocument();
  });

  it('등록한 사진이 없으면 메뉴에 `기본 이미지로 변경`이 보이지 않는다', async () => {
    const { container } = renderWithQuery(<ProfileImageEditor />);
    await waitFor(() => expect(container.querySelector(DEFAULT_ICON)).toBeInTheDocument());

    await userEvent.click(getCameraButton());

    expect(await screen.findByRole('menuitem', { name: '앨범에서 선택' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: '기본 이미지로 변경' })).not.toBeInTheDocument();
  });

  it('`기본 이미지로 변경`을 누르면 삭제를 한 번 요청하고 토스트 없이 기본 아이콘이 보인다', async () => {
    const addToast = vi.spyOn(toast, 'add');
    mockSavedImage();
    const { container } = renderWithQuery(<ProfileImageEditor />);
    await findProfileImage();

    await resetToDefault();

    await waitFor(() => expect(container.querySelector(DEFAULT_ICON)).toBeInTheDocument());
    expect(screen.queryByRole('img', { name: '프로필 사진' })).not.toBeInTheDocument();
    expect(onDelete).toHaveBeenCalledOnce();
    expect(addToast).not.toHaveBeenCalled();
  });

  it('삭제하는 중에는 카메라 버튼을 누를 수 없다', async () => {
    let respond: () => void = () => {};
    const pending = new Promise<void>((resolve) => {
      respond = resolve;
    });
    mockSavedImage();
    server.use(
      http.delete(PROFILE_IMAGE_PATH, async () => {
        await pending;
        return new HttpResponse(null, { status: 204 });
      })
    );
    renderWithQuery(<ProfileImageEditor />);
    await findProfileImage();

    await resetToDefault();

    await waitFor(() => expect(getCameraButton()).toBeDisabled());

    act(() => respond());

    await waitFor(() => expect(getCameraButton()).toBeEnabled());
  });

  it('삭제에 실패하면(500) 안내하고 사진이 남는다', async () => {
    const addToast = vi.spyOn(toast, 'add');
    mockSavedImage();
    server.use(http.delete(PROFILE_IMAGE_PATH, () => new HttpResponse(null, { status: 500 })));
    renderWithQuery(<ProfileImageEditor />);
    await findProfileImage();

    await resetToDefault();

    await waitFor(() =>
      expect(addToast).toHaveBeenCalledWith(
        expect.objectContaining({ description: '프로필 사진 변경에 실패했어요.' })
      )
    );
    expect(screen.getByRole('img', { name: '프로필 사진' })).toHaveAttribute('src', 'blob:1');
  });
});
