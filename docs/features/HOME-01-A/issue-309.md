# Issue #309: [feat] 프로필 사진 등록·표시

> 기획 `issues.md` Issue 5. 시그니처·시나리오 승인 2026-12-17. 시안 `89:3430`(아바타 카메라 배지). 사진이 있는 상태의 시안은 없음.

## 확정된 시그니처

```typescript
// apps/web/src/shared/model/use-pick-image.ts — 대표 사진과 프로필이 같이 쓴다
export type PickImageErrorReason = 'denied' | 'pickFailed' | 'decodeFailed' | 'unsupportedType';
function usePickImage(params: {
  onPick: (dataUrl: string) => void;
  onError: (reason: PickImageErrorReason) => void;
}): {
  isPicking: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  pick: () => void;
  handleFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

// apps/web/src/features/profile-image
function useProfileImage(): { imageUrl: string | null }; // 없거나 못 불러오면 null
function useUploadProfileImage(): {
  upload: (image: Blob) => Promise<void>; // 진행 중에 다시 부르면 무시
  isUploading: boolean;
};
function ProfileImageEditor(): React.JSX.Element; // 아바타 + 카메라 버튼 + 자르기
```

## 정한 것

- 사진 고르기는 `shared/model`에 둔다. features끼리는 import할 수 없어 `features/pick-image`로는 모임 만들기에서 쓸 수 없다.
- 업로드에 성공하면 올린 사진을 바로 보여 주고 다시 조회하지 않는다. 방금 올린 사진을 또 내려받을 필요가 없다.
- 받은 사진은 다시 확인하지 않고(`staleTime: Infinity`) 마이페이지를 나간 뒤 5분까지 쓴다. 다른 기기에서 바꾼 사진은 그 뒤나 앱을 다시 켤 때 보인다.
- 프로필은 긴 변 720px로 줄인다. 표시 크기가 84px이다.
- 조회에 실패하면 알리지 않고 기본 아이콘을 보여 준다.
- 카메라 버튼은 바로 앨범을 열지 않고 메뉴(`앨범에서 선택`)를 띄운다. 서버에 삭제 API가 생기면 `기본 이미지로 변경`을 여기에 더하고, 사진이 있을 때만 보이게 한다. 메뉴 시안은 없다.
- ⚠️ 기획 확인 필요: `앨범에서 선택`, `프로필 사진 변경에 실패했어요.`, `사진 접근을 허용하면 프로필 사진을 등록할 수 있어요`

## 테스트 시나리오

### 정상

- [x] [정상] ProfileImageEditor — 등록한 사진이 있으면 아바타에 그 사진이 보인다
- [x] [정상] ProfileImageEditor — 카메라 버튼을 누르면 메뉴가 뜨고 `앨범에서 선택`을 골라야 사진을 고른다
- [x] [정상] ProfileImageEditor — 파일을 고르면 1:1 원형 자르기 화면이 뜬다
- [x] [정상] ProfileImageEditor — `완료`하면 JPEG 1장을 올리고 토스트 없이 아바타가 바뀐다
- [x] [정상] ProfileImageEditor — `취소`하면 올리지 않고 아바타가 그대로다

### 경계

- [x] [경계] ProfileImageEditor — 사진이 없으면(404) 기본 아이콘과 `프로필 사진 변경` 버튼이 보인다
- [x] [경계] ProfileImageEditor — 올리는 중에는 카메라 버튼을 누를 수 없다
- [x] [경계] useProfileImage — 화면을 벗어나면 만든 임시 주소를 해제한다

### 예외

- [x] [예외] ProfileImageEditor — 올리기에 실패하면(413) 안내하고 이전 사진이 남는다
- [x] [예외] MyPage — 조회가 500이어도 기본 아바타와 나머지 영역이 보인다
- [x] [예외] ProfileImageEditor — 사진 접근을 거부하면 안내한다
- [x] [예외] CoverStep — 기존 대표 사진 테스트가 그대로 통과한다

## AC 커버리지

| AC      | 커버하는 시나리오         |
| ------- | ------------------------- |
| AC-5-1  | 사진 없음(404)            |
| AC-5-2  | 사진 있음, 임시 주소 해제 |
| AC-5-3  | 사진 없음(404)            |
| AC-5-4  | 사진 있음                 |
| AC-5-5  | 1:1 원형 자르기 화면      |
| AC-5-6  | `완료`                    |
| AC-5-7  | 올리기 실패(413)          |
| AC-5-8  | 올리는 중                 |
| AC-5-9  | `취소`                    |
| AC-5-10 | 기존 대표 사진 테스트     |
