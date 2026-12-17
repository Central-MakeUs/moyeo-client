# Issue #324: 마이페이지 프로필 사진 로딩 스켈레톤

> 시안 없음 (2026-12-17). 기존 `Skeleton`의 원형을 쓴다.

## 시그니처

```ts
// shared/ui/avatar
interface AvatarProps {
  /** 이미지 주소를 아직 모르는 동안 true. */
  isLoading?: boolean;
}
// features/profile-image
function useProfileImage(): { imageUrl: string | null; isLoading: boolean };
```

## 정한 것

- 공용 스켈레톤을 연한 색(기존 토큰의 60%)과 2초 pulse로 바꾼다. 움직임은 `animation`(`pulse` 기본 · `wave`)으로 고를 수 있다. 기존 색과 wave가 콘텐츠보다 눈에 띄었다 (2026-12-18).
- 주소를 받은 뒤 이미지가 그려지기 전까지도 스켈레톤을 유지한다. 그 사이에 기본 이미지가 깜빡이지 않게 한다.
- 조회에 실패하면 재시도가 끝난 뒤 기본 이미지를 보여 준다.

## 테스트 시나리오

- [x] [정상] Avatar — isLoading이면 스켈레톤이 보이고 기본 아이콘이 없다
- [x] [정상] ProfileImageEditor — 사진을 받는 동안 스켈레톤이 보이고 카메라 버튼을 누를 수 있다
- [x] [경계] Avatar — 주소가 있고 이미지가 아직 로드되지 않았으면 스켈레톤이 보인다
- [x] [경계] ProfileImageEditor — 등록한 사진이 없으면(404) 스켈레톤이 사라지고 기본 아이콘이 보인다
- [x] [예외] ProfileImageEditor — 조회에 실패하면(500) 스켈레톤이 사라지고 기본 아이콘이 보인다
