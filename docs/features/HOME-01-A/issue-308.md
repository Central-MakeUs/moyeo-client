# Issue #308: [feat] 모임 대표 사진 자르기

> 기획 `issues.md` Issue 4. 시그니처·시나리오 승인 2026-12-17. 시안 없음 (디자이너가 디자인 시스템 기반으로 구현하도록 위임).

## 확정된 시그니처

```typescript
// apps/web/src/shared/lib/image-crop.ts
export interface PixelArea {
  x: number;
  y: number;
  width: number;
  height: number;
}
function toOutputSize(area: PixelArea, maxEdge: number): { width: number; height: number };
function cropImage(
  src: string,
  area: PixelArea,
  options: { maxEdge: number; quality: number }
): Promise<string>;

// apps/web/src/shared/ui/image-cropper — 프로필 사진(#309)도 같이 쓴다
export interface ImageCropperProps {
  imageSrc: string;
  aspect: number;
  shape: 'rect' | 'round';
  onCancel: () => void;
  onComplete: (area: PixelArea) => void;
}

// apps/web/src/features/meeting/create-meeting/model/use-cover-image-picker.ts
const COVER_IMAGE_ASPECT = 5 / 3;
// 반환값에 추가
cropSource: string | null; // 값이 있으면 자르기 화면을 띄운다
completeCrop: (area: PixelArea) => Promise<void>;
cancelCrop: () => void;
```

## 정한 것

- 대표 사진은 5:3으로 자른다(홈 카드·만들기 미리보기와 가장 가까운 비율).
- 모임 현황 배경은 고정 높이(166px) 대신 360:166 비율을 쓴다. 넓은 폰에서도 잘리는 정도가 같다.
  - 시안의 360×216에는 상태바가 들어 있다(2026-12-17 확인). 앱은 상태바 아래부터 그리므로 그만큼 뺀 166을 쓴다.
  - 사진을 상태바 뒤까지 채우는 일은 별도 작업이다.
- 틀은 고정하고 사진을 옮기거나 3배까지 확대한다. 앱의 뒤로가기는 `취소`와 같다.
- 결과는 data URL이다. 초안이 문자열로 저장되고, 업로드는 기존 `dataUrlToBlob`을 쓴다.
- 자르기 실패 문구는 기존 `사진을 등록하지 못했어요. 다른 사진을 선택해주세요`를 쓴다.
- 손동작과 실제 잘린 결과는 localhost와 실기기에서 확인한다.

## 테스트 시나리오

### 정상

- [x] [정상] toOutputSize — 2400×1440을 최대 1440으로 줄이면 1440×864를 반환한다
- [x] [정상] ImageCropper — 렌더하면 `취소`·`완료`와 `사진 자르기 영역`이 보인다
- [x] [정상] ImageCropper — `완료`를 누르면 픽셀 좌표로 `onComplete`가 1회 호출된다
- [x] [정상] ImageCropper — `취소`를 누르면 `onCancel`만 1회 호출된다
- [x] [정상] CoverStep — 앱에서 사진을 고르면 자르기 화면이 뜨고 초안은 비어 있다
- [x] [정상] CoverStep — 브라우저에서 파일을 고르면 자르기 화면이 뜨고 초안은 비어 있다
- [x] [정상] CoverStep — `완료`하면 화면이 닫히고 자른 사진이 미리보기에 나온다

### 경계

- [x] [경계] toOutputSize — 640×384는 확대하지 않고 그대로 반환한다
- [x] [경계] toOutputSize — 1000×1000은 1:1을 유지한 채 그대로 반환한다
- [x] [경계] ImageCropper — 사진이 준비되기 전에는 `완료`를 누를 수 없다
- [x] [경계] ImageCropper — 네이티브 뒤로가기가 오면 `onCancel`이 1회 호출된다
- [x] [경계] CoverStep — 사진 A가 있을 때 `취소`하면 A가 남는다

### 예외

- [x] [예외] CoverStep — 자르기에 실패하면 안내가 뜨고 이전 사진이 남는다
- [x] [예외] CoverStep — 권한 거부·불러오기 실패·형식 오류 안내가 그대로다 (기존 테스트)

## AC 커버리지

| AC     | 커버하는 시나리오                     |
| ------ | ------------------------------------- |
| AC-4-1 | toOutputSize 2400×1440, 640×384       |
| AC-4-2 | toOutputSize 1000×1000                |
| AC-4-3 | ImageCropper 렌더                     |
| AC-4-4 | ImageCropper `완료`, `취소`           |
| AC-4-5 | CoverStep 앱·브라우저에서 사진 고르기 |
| AC-4-6 | CoverStep `완료`                      |
| AC-4-7 | CoverStep `취소`                      |
| AC-4-8 | CoverStep 기존 안내 테스트            |
