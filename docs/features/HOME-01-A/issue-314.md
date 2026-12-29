# Issue #314: [feat] 저장된 출발지 수정

> 기획 `issues.md` Issue 8. 시그니처·시나리오 승인 2026-12-25. 시안 `95:4228`(시트) · `95:4356`(이름 화면) — ⚠️ 아직 대조하지 못했다.

## 확정된 시그니처

```typescript
// apps/web/src/features/saved-place/edit
function useUpdateSavedPlace(params: { onSaved: () => void }): {
  update: (placeId: number, request: RenameSavedPlaceRequest) => Promise<void>; // 진행 중에 다시 부르면 무시
  isSaving: boolean;
};

// apps/web/src/features/saved-place/add-saved-place/ui/saved-place-label-form.tsx
export interface SavedPlaceLabelFormProps {
  address: string;
  /** 수정할 때 처음 보여 줄 값. 없으면 아무 칩도 고르지 않은 상태다. */
  initialLabel?: SavedPlaceLabel;
  isSaving: boolean;
  onSubmit: (label: SavedPlaceLabel) => void;
}

// apps/web/src/widgets/mypage/ui/saved-place-menu-drawer.tsx
export interface SavedPlaceMenuDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}

// apps/web/src/_pages/saved-place-edit — 라우트 /mypage/departure/edit?placeId={id}
export function SavedPlaceEditPage(): React.JSX.Element;
```

## 정한 것

- 수정 대상은 주소의 `placeId`로 찾는다. 새로고침해도 같은 출발지가 열린다.
- `placeId`가 없거나 목록에 없거나 목록 조회에 실패하면 `/mypage`로 보낸다. 재시도는 마이페이지에 있다.
- 폼은 추가 화면과 함께 쓴다. feature끼리는 import할 수 없어 `_pages`에서 폼과 수정 훅을 조립한다.
- 바뀐 것이 없으면 `저장`을 비활성화한다. 약속 정보·닉네임 수정과 같은 방식이다 (2026-12-25).
- 성공하면 재조회를 기다리지 않고 목록의 카드를 바로 바꾼다.
- 제목은 추가 화면과 같게, 시트 버튼은 `수정` → `삭제` 순서로 둔다 — ⚠️ 시안 확인 필요
- 실패 문구 `출발지 수정에 실패했어요.` — ⚠️ 기획 확인 필요
- slice 이름은 `edit`이다. `edit-saved-place`면 그룹의 세 slice가 모두 `saved-place`를 반복해 steiger `repetitive-naming`에 걸린다.
- stackflow 이전(#329) 때 이 화면도 스택에 등록한다.

## 테스트 시나리오

### 정상

- [x] [정상] SavedPlaceSection — id 3 `모여네 집`의 더보기에서 `수정`을 누르면 `/mypage/departure/edit?placeId=3`으로 이동한다
- [x] [정상] SavedPlaceEditPage — `모여네 집`(OTHER)이면 주소, 선택된 `직접 입력` 칩, 입력값 `모여네 집`이 보인다
- [x] [정상] SavedPlaceEditPage — `회사`(WORK)면 `회사` 칩이 선택돼 있고 이름 입력 필드가 없다
- [x] [정상] SavedPlaceEditPage — `회사`를 고르고 저장하면 PATCH 본문이 `{ alias: '회사', category: 'WORK' }`이고 마이페이지로 돌아간다
- [x] [정상] useUpdateSavedPlace — 성공하면 재조회 전에 목록 캐시의 id 3만 `회사`·WORK로 바뀐다

### 경계

- [x] [경계] SavedPlaceEditPage — 이름을 모두 지우면 `저장`이 비활성이다
- [x] [경계] SavedPlaceEditPage — 바꾼 것이 없으면 `저장`이 비활성이고, `회사`를 고르면 활성화되며, 되돌리면 다시 비활성이다
- [x] [경계] SavedPlaceEditPage — 이름 뒤에 공백만 붙이면 `저장`이 비활성이다
- [x] [경계] SavedPlaceEditPage — 되감을 기록 없이 바로 들어와 저장하면 `/mypage`로 replace한다

### 예외

- [x] [예외] SavedPlaceEditPage — PATCH가 500이면 토스트가 뜨고, 이동하지 않으며, 입력이 그대로 남는다
- [x] [예외] SavedPlaceEditPage — 목록에 없는 `placeId`면 `/mypage`로 replace한다
- [x] [예외] SavedPlaceEditPage — 목록 조회가 500이면 `/mypage`로 replace한다
- [x] [예외] useUpdateSavedPlace — 진행 중에 다시 불러도 PATCH는 1회다

## AC 커버리지

| AC     | 커버하는 시나리오                                         |
| ------ | --------------------------------------------------------- |
| AC-8-1 | [정상] `수정` 이동 · [정상] `모여네 집` 현재 값           |
| AC-8-2 | [정상] 회사로 저장 · [정상] useUpdateSavedPlace 목록 캐시 |
| AC-8-3 | [예외] PATCH 500                                          |
