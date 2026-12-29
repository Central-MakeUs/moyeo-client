# Issue #307: [feat] 출발지 검색 화면에서 저장된 출발지 고르기

> 기획 `issues.md` Issue 3. 시그니처·시나리오 승인 2026-12-17. 시안 `90:7040`(목록) · `90:7026`(빈 상태).

## 확정된 시그니처

```typescript
// apps/web/src/entities/place/ui/place-search-view.tsx
idleContent?: React.ReactNode; // 검색어가 비었을 때 안내 문구 대신 표시

// apps/web/src/entities/place/model/to-departure-draft.ts
export function toDepartureDraft(place: SavedPlace): DepartureDraft; // name = displayName, 비면 address

// apps/web/src/entities/place/ui/saved-place-picker.tsx — 조회 실패면 아무것도 그리지 않는다
export interface SavedPlacePickerProps {
  onSelect: (place: DepartureDraft) => void;
}

// SavedPlaceCard · SavedPlaceList
tone?: 'default' | 'muted'; // muted = 회색 배경 + 회색 아이콘
```

회원 판단은 호출부가 한다: 참여는 초안의 `identity.kind === 'member'`, 응답 수정은 `useSession().status === 'authenticated'`, 모임 생성은 항상 회원이다. 마이페이지 출발지 추가 검색은 `idleContent`를 넘기지 않는다.

## 시안과 다른 점

- `현재 위치로 찾기`는 이번 범위가 아니다.
- 검색창 안내 문구는 시안이 `출발지를 입력해주세요`, 코드가 `서울·경기 내 출발지를 검색해주세요`다. 코드를 유지한다. ⚠️ 디자인 확인 필요
- 로딩 상태는 시안에 없다. 카드 모양 스켈레톤 1장을 쓴다.

## 테스트 시나리오

### 정상

- [x] [정상] toDepartureDraft — 별칭이 `집`, 장소 이름이 `성산로 128`이면 name은 `성산로 128`이다
- [x] [정상] PlaceSearchView — 검색어가 비었으면 `idleContent`가 보이고 `합`을 입력하면 사라진다
- [x] [정상] SavedPlacePicker — 2개면 제목 아래에 회색 아이콘 카드 2개가 보인다
- [x] [정상] DepartureSearchPage — 회원이 `집`을 탭하면 초안에 담고 출발지 화면으로 간다
- [x] [정상] DepartureSearchRoute — `집`을 탭하면 초안에 담고 닫는다
- [x] [정상] EditDepartureSearchPage — 로그인 회원이 `집`을 탭하면 초안에 담고 되감는다

### 경계

- [x] [경계] toDepartureDraft — displayName이 비면 name은 주소다
- [x] [경계] SavedPlacePicker — 0개면 `저장된 출발지가 없어요` 안내가 보인다
- [x] [경계] SavedPlacePicker — 응답 전에는 스켈레톤 1장이 보인다

### 예외

- [x] [예외] SavedPlacePicker — 조회가 500이면 아무것도 보이지 않는다
- [x] [예외] DepartureSearchPage — 게스트면 영역이 없고 `GET /api/me/places`를 0회 요청한다
- [x] [예외] EditDepartureSearchPage — 로그인하지 않은 게스트면 영역이 없고 `GET /api/me/places`를 0회 요청한다

## AC 커버리지

| AC     | 커버하는 시나리오                                                                    |
| ------ | ------------------------------------------------------------------------------------ |
| AC-3-1 | toDepartureDraft 2개                                                                 |
| AC-3-2 | PlaceSearchView (`idleContent` 없는 경우는 기존 테스트)                              |
| AC-3-3 | SavedPlacePicker — 2개                                                               |
| AC-3-4 | DepartureSearchPage — 회원                                                           |
| AC-3-5 | SavedPlacePicker — 0개                                                               |
| AC-3-6 | DepartureSearchPage — 게스트                                                         |
| AC-3-7 | SavedPlacePicker — 500 (검색 자체는 기존 DepartureSearchPage 테스트)                 |
| AC-3-8 | DepartureSearchRoute · EditDepartureSearchPage                                       |
| AC-3-9 | 자동 테스트 없음. `SavedPlaceSearchPage`가 `idleContent`를 넘기지 않는지 코드로 확인 |
