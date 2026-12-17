# Issue #313: [feat] 저장된 출발지 삭제

> 기획 `issues.md` Issue 7. 시그니처·시나리오 승인 2026-12-17. 시안 `95:4166`(카드) · `95:4228`(시트) · `95:4292`(확인창).

## 확정된 시그니처

```typescript
// apps/web/src/features/saved-place/delete-saved-place
function useDeleteSavedPlace(params: { onSettled: () => void }): {
  deletePlace: (placeId: number) => Promise<void>; // 진행 중에 다시 부르면 무시
  isDeleting: boolean;
};

export interface DeleteSavedPlaceDialogProps {
  placeId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// apps/web/src/widgets/mypage/ui/saved-place-menu-drawer.tsx
export interface SavedPlaceMenuDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => void;
}

// apps/web/src/widgets/mypage/ui/editable-saved-place-list.tsx — 더보기 → 시트 → 확인창 상태를 갖는다
export interface EditableSavedPlaceListProps {
  places: SavedPlace[];
}

// apps/web/src/entities/place/ui/saved-place-list.tsx
renderTrailing?: (place: SavedPlace) => React.ReactNode;
```

## 정한 것

- 시트의 `수정`은 #314에서 넣는다. 지금 넣으면 눌러도 동작이 없다.
- 삭제 중에는 확인창을 열어 두고 로딩을 보여 준다(회원 탈퇴 창과 같은 방식).
- 성공하면 목록 재조회를 기다리지 않고 카드를 바로 없앤다.
- 실패 문구 `출발지 삭제에 실패했어요.` — ⚠️ 기획 확인 필요 (시안 없음)

## 테스트 시나리오

### 정상

- [x] [정상] SavedPlaceSection — `집`의 더보기를 누르면 시트에 `삭제`가 보인다
- [x] [정상] SavedPlaceSection — `삭제`를 누르면 확인창이 뜨고 DELETE는 0회다
- [x] [정상] SavedPlaceSection — 확인창에서 `삭제`하면 DELETE 1회, `집`만 사라지고 `회사`는 남는다
- [x] [정상] SavedPlaceSection — `취소`하면 DELETE 0회, `집`이 그대로 보인다

### 경계

- [x] [경계] SavedPlaceSection — 3개일 때 1개를 지우면 `출발지 추가`가 다시 검색 링크가 된다
- [x] [경계] SavedPlaceSection — 마지막 1개를 지우면 `출발지 추가`만 남는다

### 예외

- [x] [예외] SavedPlaceSection — DELETE가 500이면 토스트가 뜨고 `집`이 그대로 보인다
- [x] [예외] useDeleteSavedPlace — 진행 중에 다시 불러도 DELETE는 1회다

## AC 커버리지

| AC     | 커버하는 시나리오          |
| ------ | -------------------------- |
| AC-7-1 | [정상] 더보기 → `삭제`     |
| AC-7-2 | [정상] 확인창, DELETE 0회  |
| AC-7-3 | [정상] 삭제 성공           |
| AC-7-4 | [정상] 취소                |
| AC-7-5 | [예외] 500                 |
| AC-7-6 | [예외] useDeleteSavedPlace |
