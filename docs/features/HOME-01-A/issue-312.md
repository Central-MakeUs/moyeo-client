# Issue #312: [feat] 저장된 출발지 최대 3개 제한

> 기획 `issues.md` Issue 6. 시그니처·시나리오 승인 2026-12-17.

## 확정된 시그니처

```typescript
// apps/web/src/entities/place/model/saved-place-limit.ts
export const MAX_SAVED_PLACES = 3;
export const SAVED_PLACE_LIMIT_MESSAGE = '출발지는 최대 3개까지 저장할 수 있어요'; // ⚠️ 기획 확인 필요
export function hasReachedSavedPlaceLimit(count: number): boolean;
```

컴포넌트 props 변경 없음. 이름 화면은 따로 막지 않는다 — 검색에서 고른 결과 없이 들어오면 이미 `/mypage`로 돌려보낸다.

## 함께 고치는 버그 (#306)

저장 후 `replace('/mypage')`하면 방문 기록이 `마이페이지 → 검색 → 마이페이지`가 되어, 뒤로 가면 끝난 검색 화면이 다시 나온다. 저장 후에는 두 단계 되감는다(`history.go(-2)`). 기록이 부족하면(`history.length <= 2`, 검색 주소로 바로 진입) 지금처럼 `/mypage`로 replace한다.

검색 화면에 스크롤이 두 개 생기는 문제도 함께 고친다. 결과 개수를 읽어 주는 `sr-only` 문구가 목록 밖으로 삐져나가 페이지를 늘렸다(`PlaceSearchView` 공용, 검색 화면 4곳 모두). jsdom은 높이를 계산하지 않아 화면에서 확인한다.

## 테스트 시나리오

### 정상

- [x] [정상] SavedPlaceSection — 저장된 출발지가 2개면 `출발지 추가`가 `/mypage/departure/search` 링크다 (#305 기존 테스트가 검증)
- [x] [정상] SavedPlaceLabelPage — 마이페이지 → 검색 → 이름에서 저장해 201이면 두 단계 되감고 replace하지 않는다 (#306 테스트 교체)

### 경계

- [x] [경계] hasReachedSavedPlaceLimit — 저장 개수가 2, 3, 4면 false, true, true를 반환한다
- [x] [경계] SavedPlaceSection — 4개면 카드 4개가 모두 보이고 추가 링크는 없다
- [x] [경계] SavedPlaceLabelPage — 되감을 기록이 부족하면 저장 후 `/mypage`로 replace한다

### 예외

- [x] [예외] SavedPlaceSection — 3개일 때 `출발지 추가`를 누르면 토스트가 뜨고 검색 링크는 없다
- [x] [예외] SavedPlaceSearchPage — 3개인 채 바로 들어오면 토스트가 뜨고 `/mypage`로 replace한다
- [x] [예외] SavedPlaceSearchPage — 목록 조회가 500이면 막지 않고 검색 화면을 보여 준다

## AC 커버리지

| AC     | 커버하는 시나리오                           |
| ------ | ------------------------------------------- |
| AC-6-1 | [경계] hasReachedSavedPlaceLimit            |
| AC-6-2 | [예외] SavedPlaceSection — 3개              |
| AC-6-3 | [정상] SavedPlaceSection — 2개              |
| AC-6-4 | [경계] SavedPlaceSection — 4개              |
| AC-6-5 | [예외] SavedPlaceSearchPage — 3개 바로 진입 |
| AC-6-6 | [예외] SavedPlaceSearchPage — 조회 500      |
