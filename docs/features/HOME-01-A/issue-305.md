# Issue #305: [feat] 마이페이지 저장된 출발지 목록

> 기획 `issues.md` Issue 1 · `prd.md` ADR-1. 시그니처 승인 2026-12-11.

## 확정된 시그니처

### API 공개 (shared)

```typescript
// apps/web/src/shared/api/index.ts
// my-place와 member가 operationId `save`를 함께 써서 orval이 my-place 쪽을 `save1`로 생성한다(server-requests.md O1).
// `export *` 대신 이름을 붙여 공개한다.
export {
  findAll as findMyPlaces,
  getFindAllQueryKey as getMyPlacesQueryKey,
  useFindAll as useMyPlaces,
  save1 as saveMyPlace, // #306 — orval이 member와 겹쳐 save1로 생성
  useSave1 as useSaveMyPlace, // #306
} from './generated/my-place/my-place';
```

### 타입 / 변환

```typescript
// apps/web/src/entities/place/model/saved-place.ts
type SavedPlaceCategory = 'HOME' | 'WORK' | 'OTHER';

interface SavedPlace {
  id: number;
  alias: string;
  /** 응답에 없으면 'OTHER'. */
  category: SavedPlaceCategory;
  displayName: string;
  address: string;
  latitude?: number;
  longitude?: number;
}

function toSavedPlace(response: SavedPlaceResponse): SavedPlace; // 구현 예정
```

### 훅

```typescript
// apps/web/src/entities/place/api/use-saved-places-query.ts — 조회 래퍼는 api/ (fsd-entities §2)
interface UseSavedPlacesQueryResult {
  /** 서버 순서(최신순) 그대로. 로딩·오류 중에는 []. */
  places: SavedPlace[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

/** enabled는 #307에서 게스트일 때 요청을 막는 데 쓴다. 기본 true. */
function useSavedPlacesQuery(options?: { enabled?: boolean }): UseSavedPlacesQueryResult; // 구현 예정
```

### 컴포넌트 Props

```typescript
// apps/web/src/entities/place/ui/saved-place-card.tsx
interface SavedPlaceCardProps {
  place: SavedPlace;
  /** 없으면 정적 카드(#305), 있으면 버튼(#307). */
  onSelect?: (place: SavedPlace) => void;
  /** 수정·삭제 확장 자리. */
  trailing?: React.ReactNode;
  className?: string;
}

// apps/web/src/entities/place/ui/saved-place-list.tsx
interface SavedPlaceListProps {
  places: SavedPlace[];
  onSelect?: (place: SavedPlace) => void;
}

// apps/web/src/widgets/mypage/ui/saved-place-section.tsx
interface SavedPlaceSectionProps {
  /** `출발지 추가` 링크 목적지. '/mypage/departure/search'. */
  addHref: string;
}
// 내부에서 useSavedPlacesQuery. 로딩=스켈레톤, 오류=`결과를 불러오지 못했어요`+`다시 시도하기`,
// 0개=테두리 카드 `출발지 추가`, 1개 이상=목록 + `출발지 추가` 텍스트 링크
```

### 기타

- 용도 아이콘 `place-home` · `place-work` · `place-other` — Figma SVG를 `shared/assets/icons`에 추가 후 `pnpm generate:icons`
- `출발지 추가`는 이동이라 버튼이 아니라 **링크**
- 오류 처리: 조회 실패는 throw 하지 않고 `isError`로 섹션 안에서만 표시. 마이페이지 다른 영역은 영향 없음

## 테스트 시나리오

### 정상

- [x] [정상] toSavedPlace — `{ id: 1, alias: '집', category: 'HOME', displayName: '성산로 128', address: '서울특별시 마포구 성산로 128', latitude: 37.56, longitude: 126.9 }`를 변환하면 같은 값의 `SavedPlace`를 반환한다
- [x] [정상] useSavedPlacesQuery — 응답이 `회사`(id 2), `집`(id 1) 순이면 `places`가 같은 순서의 2개이고 `isError === false`다
- [x] [정상] SavedPlaceCard — `onSelect` 없이 `집`·`서울특별시 마포구 성산로 128`을 렌더하면 두 텍스트가 보이고 버튼 역할 요소가 0개다
- [x] [정상] SavedPlaceCard — `category: 'WORK'`면 회사 아이콘이, `'HOME'`이면 집 아이콘이 렌더된다
- [x] [정상] SavedPlaceCard — `trailing`에 `<button>메뉴</button>`을 넘기면 카드 안에 `메뉴` 버튼이 보인다
- [x] [정상] SavedPlaceSection — 목록 2개(`회사`, `집`)면 `저장된 출발지` 제목 아래 카드가 `회사` → `집` 순으로 보이고, `출발지 추가` 링크 1개가 `/mypage/departure/search`를 가리킨다
- [x] [정상] 마이페이지 — 목록 응답이 있으면 닉네임 아래에 `저장된 출발지` 섹션이, 그 아래에 `도움말` 섹션이 보인다

### 경계

- [x] [경계] toSavedPlace — `category`가 없으면 `'OTHER'`가 된다
- [x] [경계] toSavedPlace — `displayName`·`address`가 없으면 빈 문자열, `latitude`·`longitude`가 없으면 `undefined`다
- [x] [경계] useSavedPlacesQuery — `{ enabled: false }`면 `GET /api/me/places`를 0회 요청하고 `places`는 `[]`다
- [x] [경계] SavedPlaceSection — 응답이 `{ places: [] }`면 카드는 0개이고 `출발지 추가` 링크 1개만 보인다
- [x] [경계] SavedPlaceSection — 응답 전에는 스켈레톤이 보이고 `출발지 추가`·오류 문구는 보이지 않는다
- [x] [경계] SavedPlaceCard — 카드(`onSelect` 없음)를 클릭해도 아무 콜백도 호출되지 않고 경로가 바뀌지 않는다

### 예외

- [x] [예외] useSavedPlacesQuery — 응답이 500이면 `isError === true`, `places`는 `[]`다
- [x] [예외] SavedPlaceSection — 응답이 500이면 `결과를 불러오지 못했어요`와 `다시 시도하기` 버튼이 보이고 카드·`출발지 추가`는 보이지 않는다
- [x] [예외] SavedPlaceSection — 오류 상태에서 `다시 시도하기`를 누르면 `GET /api/me/places`가 다시 요청되고(총 2회), 두 번째 응답이 성공이면 카드가 보인다
- [x] [예외] 마이페이지 — 목록 응답이 500이어도 닉네임·`도움말`·`로그아웃` 영역은 그대로 보인다

## AC 커버리지

| AC                                | 커버하는 시나리오                                                                                                            |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| AC-1-1 변환·OTHER 기본값          | [정상] toSavedPlace 변환 · [경계] category 없음 · [경계] 빈 필드                                                             |
| AC-1-2 2개·순서·추가 링크         | [정상] useSavedPlacesQuery 순서 · [정상] SavedPlaceSection 2개 · [정상] 카드 텍스트 · [정상] 아이콘 · [정상] 마이페이지 배치 |
| AC-1-3 0개                        | [경계] SavedPlaceSection 빈 목록                                                                                             |
| AC-1-4 오류·재시도·다른 영역 유지 | [예외] useSavedPlacesQuery 500 · [예외] 오류 문구 · [예외] 재시도 2회 · [예외] 마이페이지 다른 영역                          |
| AC-1-5 카드 탭 무동작             | [정상] 버튼 0개 · [경계] 클릭 무동작                                                                                         |
| (확장) trailing 슬롯 · enabled    | [정상] trailing · [경계] enabled false                                                                                       |
