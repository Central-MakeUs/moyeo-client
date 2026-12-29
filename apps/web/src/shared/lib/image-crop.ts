/** 원본 사진 기준 픽셀 영역. */
export interface PixelArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CropImageOptions {
  /** 결과물의 긴 변 상한(px). 이보다 작은 영역은 확대하지 않는다. */
  maxEdge: number;
  /** JPEG 품질(0~1) */
  quality: number;
}

const OUTPUT_MIME_TYPE = 'image/jpeg';

export function toOutputSize(
  area: PixelArea,
  maxEdge: number
): Pick<PixelArea, 'width' | 'height'> {
  const scale = Math.min(1, maxEdge / Math.max(area.width, area.height));

  return { width: Math.round(area.width * scale), height: Math.round(area.height * scale) };
}

/**
 * 사진에서 영역만 잘라 JPEG data URL로 만든다. 업로드할 때는 `dataUrlToBlob`으로 되돌린다.
 *
 * @throws 사진을 읽을 수 없거나 캔버스를 쓸 수 없으면 reject한다.
 */
export async function cropImage(
  src: string,
  area: PixelArea,
  { maxEdge, quality }: CropImageOptions
): Promise<string> {
  const image = new Image();
  image.src = src;
  await image.decode();

  const { width, height } = toOutputSize(area, maxEdge);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('Canvas 2D context is unavailable');
  }

  context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, width, height);

  return canvas.toDataURL(OUTPUT_MIME_TYPE, quality);
}
