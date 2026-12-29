# Issue #306: [feat] 저장된 출발지 추가 — 검색 → 이름 → 저장

> 기획 `issues.md` Issue 2 · `prd.md` ADR-1. 시그니처 승인 2026-12-11.

## 확정된 시그니처

### 이슈 본문과 다르게 잡은 것 (규칙 맞춤)

- store: `add-saved-place-draft.ts` → `add-saved-place-store.ts` / `useAddSavedPlaceStore` (`state-convention.md` §2)
- `canSave` 플래그 대신 `toSavedPlaceLabel`이 `null`이면 저장 불가. AC의 `canSave === true`는 "null이 아님"으로 검증
- 저장 mutation 훅은 `api/` (`api-convention.md` §4)
- 저장 후 이동은 페이지가 `onSaved`로 정한다 (`fsd-pages.md` §4)
- 화면은 라우트 파일이 아니라 `_pages/saved-place-add` (`fsd-pages.md` §1)

### 검색 화면 (entities)

```typescript
// apps/web/src/entities/place/ui/place-search-view.tsx
export interface PlaceSearchViewProps {
  inviteCode?: string;
  /** 두 번째 인자는 원본 검색 결과. 기존 호출부는 무시해도 된다. */
  onSelect: (place: DepartureDraft, result: Result) => void;
  onBack: () => void;
}
```

### 이름 판정 · 요청 변환 (features/saved-place/add-saved-place/model)

```typescript
// saved-place-label.ts
export type SavedPlaceChip = 'HOME' | 'WORK' | 'OTHER';
export const MAX_SAVED_PLACE_ALIAS_LENGTH = 30;

export interface SavedPlaceLabel {
  alias: string;
  category: SavedPlaceCategory; // @/entities/place
}

export interface SavedPlaceLabelInput {
  chip: SavedPlaceChip | null;
  /** chip === 'OTHER'일 때만 본다. */
  customName?: string;
}

/** 저장할 수 없는 입력(미선택·빈 이름·30자 초과)이면 null. */
export function toSavedPlaceLabel(input: SavedPlaceLabelInput): SavedPlaceLabel | null;

// to-save-place-request.ts
/** 검색 결과에 type·latitude·longitude가 없으면 "좌표"를 포함한 메시지로 throw — 호출부가 저장 실패로 처리한다. */
export function toSavePlaceRequest(result: Result, label: SavedPlaceLabel): SavePlaceRequest;
```

### 검색 → 이름 화면 사이 상태 (store)

```typescript
// add-saved-place-store.ts — persist 없음. 새로고침하면 비고, 이름 화면은 /mypage로 돌려보낸다
interface AddSavedPlaceState {
  selected: Result | null;
  select: (result: Result) => void;
  reset: () => void;
}
export const useAddSavedPlaceStore: UseBoundStore<StoreApi<AddSavedPlaceState>>;
```

### 저장 (api)

```typescript
// features/saved-place/add-saved-place/api/use-save-saved-place.ts
export interface UseSaveSavedPlaceParams {
  /** 저장 성공 후. 어디로 갈지는 호출부가 정한다. */
  onSaved: () => void;
}
export interface UseSaveSavedPlaceReturn {
  /** 진행 중에 다시 부르면 무시한다(중복 POST 방지). */
  save: (request: SavePlaceRequest) => Promise<void>;
  isSaving: boolean;
}
/** 성공: `getMyPlacesQueryKey()` 무효화 → onSaved. 실패: 토스트 `출발지 저장에 실패했어요.` */
export function useSaveSavedPlace(params: UseSaveSavedPlaceParams): UseSaveSavedPlaceReturn;
```

### 이름 화면 폼 (ui)

```typescript
// features/saved-place/add-saved-place/ui/saved-place-label-form.tsx
export interface SavedPlaceLabelFormProps {
  /** 고른 검색 결과의 주소. */
  address: string;
  isSaving: boolean;
  onSubmit: (label: SavedPlaceLabel) => void;
}
```

### 화면 (\_pages/saved-place-add)

```typescript
/** /mypage/departure/search — 결과를 고르면 select 후 /mypage/departure/label로 push. 뒤로가기는 router.back() */
export function SavedPlaceSearchPage(): React.JSX.Element;
/** /mypage/departure/label — selected가 없으면 /mypage로 replace. 저장 성공 시 reset 후 /mypage로 replace */
export function SavedPlaceLabelPage(): React.JSX.Element;
```

### 디자인 참고 (Figma `89:3894` HOME-01-AA-2/직접입력)

- 제목 `출발지 이름을 선택해주세요` — `extrabold-22`, `neutral-900`. 본문 섹션 간격 48
- 고른 주소 카드 — `neutral-10` 바탕, `rounded-10`, 위치 아이콘 28, 주소 `bold-14` `neutral-600`
- 칩 3개(가로, 간격 8) — 아이콘 20 + 이름, `rounded-8`, 흰 바탕 `neutral-50` 테두리. 선택 시 `accessible-50` 바탕 `accessible-400` 테두리
- `출발지 이름` 입력 필드 — `rounded-12`, `neutral-50` 테두리 (`직접 입력` 선택 시에만)
- 하단 CTA `저장`

## 테스트 시나리오

### 정상

- [x] [정상] toSavedPlaceLabel — `{ chip: 'HOME' }`이면 `{ alias: '집', category: 'HOME' }`을 반환한다
- [x] [정상] toSavedPlaceLabel — `{ chip: 'WORK' }`이면 `{ alias: '회사', category: 'WORK' }`를 반환한다
- [x] [정상] toSavedPlaceLabel — `{ chip: 'OTHER', customName: '  모여네 집  ' }`이면 `{ alias: '모여네 집', category: 'OTHER' }`를 반환한다
- [x] [정상] toSavePlaceRequest — 검색 결과 `{ type: 'PLACE', displayName: '강남파이낸스센터', address·roadAddress: '서울 강남구 테헤란로 152', jibunAddress: '서울 강남구 역삼동 737', latitude: 37.500028, longitude: 127.036502 }`와 `{ alias: '회사', category: 'WORK' }`를 넘기면 결과 필드를 그대로 복사하고 `alias`·`category`를 더한 요청을 반환한다
- [x] [정상] PlaceSearchView — 검색 결과를 탭하면 `onSelect`의 두 번째 인자로 그 원본 `Result`가 전달된다
- [x] [정상] SavedPlaceSearchPage — `합정역` 검색 결과 `합정역 2호선`을 탭하면 `useAddSavedPlaceStore`의 `selected`가 그 결과가 되고 `/mypage/departure/label`로 push한다
- [x] [정상] SavedPlaceLabelPage — `selected`의 주소가 `서울 마포구 양화로 지하 55`이면 `출발지 이름을 선택해주세요`, 그 주소, 칩 `집`·`회사`·`직접 입력`이 보이고 `저장`은 비활성이다
- [x] [정상] SavedPlaceLabelPage — `직접 입력`을 누르면 `출발지 이름` 입력 필드가 나타나고 `저장`은 비활성이며, `모여네 집`을 입력하면 `저장`이 활성화된다
- [x] [정상] SavedPlaceLabelPage — `집`을 고르고 `저장`을 눌러 `POST /api/me/places`가 201이면 요청 본문이 `alias: '집'`·`category: 'HOME'`이고 `/mypage`로 replace하며 토스트는 뜨지 않는다
- [x] [정상] useSaveSavedPlace — 저장이 성공하면 `getMyPlacesQueryKey()` 쿼리가 무효화되고 `onSaved`가 1회 호출된다

### 경계

- [x] [경계] toSavedPlaceLabel — `{ chip: null }`이면 `null`을 반환한다
- [x] [경계] toSavedPlaceLabel — `{ chip: 'OTHER', customName: '   ' }`이면 `null`을 반환한다
- [x] [경계] toSavedPlaceLabel — `customName`이 공백 제거 후 30자면 라벨을, 31자면 `null`을 반환한다
- [x] [경계] toSavePlaceRequest — 검색 결과에 `roadAddress`·`jibunAddress`가 없으면 요청의 두 필드는 `null`이다
- [x] [경계] useAddSavedPlaceStore — `select(result)` 후 `reset()`하면 `selected`가 `null`이다

### 예외

- [x] [예외] toSavePlaceRequest — 검색 결과에 `latitude`가 없으면 `좌표`를 포함한 메시지로 에러를 던진다
- [x] [예외] SavedPlaceLabelPage — `회사`를 고르고 `저장`을 눌러 `POST /api/me/places`가 500이면 `출발지 저장에 실패했어요.` 토스트가 뜨고 replace하지 않으며 `저장`이 다시 활성화된다
- [x] [예외] SavedPlaceLabelPage — `selected`가 `null`인 채로 렌더하면 `/mypage`로 replace한다
- [x] [예외] useSaveSavedPlace — 첫 `save`가 끝나기 전에 `save`를 한 번 더 부르면 `POST /api/me/places`는 1회만 나간다

## AC 커버리지

| AC     | 커버하는 시나리오                                                                                |
| ------ | ------------------------------------------------------------------------------------------------ |
| AC-2-1 | [정상] toSavedPlaceLabel HOME · WORK                                                             |
| AC-2-2 | [정상] toSavedPlaceLabel OTHER 공백 제거 · [경계] 공백만 · [경계] 30/31자 · [경계] chip null     |
| AC-2-3 | [정상] toSavePlaceRequest 복사 · [경계] 주소 없음 · [예외] 좌표 없음                             |
| AC-2-4 | [정상] PlaceSearchView 원본 전달 · [정상] SavedPlaceSearchPage push · [정상] 이름 화면 초기 상태 |
| AC-2-5 | [정상] 이름 화면 직접 입력                                                                       |
| AC-2-6 | [정상] 이름 화면 저장 201 · [정상] useSaveSavedPlace 무효화                                      |
| AC-2-7 | [예외] 이름 화면 저장 500                                                                        |
| AC-2-8 | [예외] 이름 화면 selected 없음 · [경계] store reset                                              |
| AC-2-9 | [예외] useSaveSavedPlace 중복 호출                                                               |
