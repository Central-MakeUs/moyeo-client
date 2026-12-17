# HOME-01-A · 이슈 분해

> 기준 문서 `prd.md`(안 1, ADR-1~4). 선행: #303 orval 재생성(프로필 사진 API).
> 두 줄은 서로 의존하지 않는다 — 병렬 진행 가능.

```
출발지 줄   #1 마이페이지 저장된 출발지 목록 ─▶ #2 출발지 추가(검색→이름→저장) ─▶ #3 검색 화면에서 고르기
사진 줄     #4 대표 사진 자르기(ImageCropper·cropImage) ─▶ #5 프로필 사진 등록·표시
```

| #   | GitHub | 제목                                      | 사용자에게 보이는 동작                                            | 선행     |
| --- | ------ | ----------------------------------------- | ----------------------------------------------------------------- | -------- |
| 1   | #305   | 마이페이지 저장된 출발지 목록             | 저장된 출발지가 카드로 보인다 / 0개면 추가 카드 / 실패하면 재시도 | #303     |
| 2   | #306   | 저장된 출발지 추가                        | `+ 출발지 추가` → 검색 → 이름 → 저장 → 목록 맨 위                 | #1       |
| 3   | #307   | 출발지 검색 화면에서 저장된 출발지 고르기 | 참여·생성·응답 수정에서 검색 전 저장된 출발지 탭으로 선택         | #1       |
| 4   | #308   | 모임 대표 사진 자르기                     | 대표 사진을 고르면 자르기 화면 → 자른 사진이 미리보기에           | —        |
| 5   | #309   | 프로필 사진 등록·표시                     | 카메라 배지 → 고르기 → 1:1 자르기 → 아바타에 표시                 | #303, #4 |

---

## Issue 1 (#305): [feat] 마이페이지 저장된 출발지 목록

### 설명

회원이 마이페이지에서 저장해 둔 출발지를 한눈에 본다. 0개일 때는 추가를 유도하는 카드가 보인다.

### 구현 범위

- `entities/place/model/saved-place.ts` — `SavedPlace` 타입(API 응답에서 화면에 필요한 필드), `toSavedPlace(response)`
- `entities/place/model/use-saved-places-query.ts` — `GET /api/me/places` 래핑, query key 공개(무효화용)
- `entities/place/ui/saved-place-card.tsx` — 용도 아이콘·별칭·주소, `trailing?` 슬롯(수정·삭제 확장용), `onSelect?`
- `entities/place/ui/saved-place-list.tsx` — 카드 목록(표시만)
- `widgets/mypage/ui/saved-place-section.tsx` — 제목 `저장된 출발지` + 목록/빈 상태/오류 상태 + `+ 출발지 추가`
- `app/(protected)/mypage/page.tsx` — 닉네임 아래에 섹션 배치
- 용도 아이콘 3종(집·회사·직접 입력) — Figma 에셋 확인 후 `shared/assets/icons` 추가

### 완료 조건 (Acceptance Criteria)

☐ AC-1-1 (범위: 단위):
Given 응답 `{ id: 1, alias: '집', category: 'HOME', displayName: '성산로 128', address: '서울특별시 마포구 성산로 128' }`
When `toSavedPlace`로 변환한다
Then `{ id: 1, alias: '집', category: 'HOME', address: '서울특별시 마포구 성산로 128', ... }`이고, `category`가 없는 응답은 `'OTHER'`가 된다

☐ AC-1-2 (범위: 통합):
Given `GET /api/me/places`가 `[{ id: 2, alias: '회사', category: 'WORK', address: '서울특별시 강남구 테헤란로 341' }, { id: 1, alias: '집', category: 'HOME', address: '서울특별시 마포구 성산로 128' }]`을 반환한다
When 마이페이지를 렌더한다
Then `저장된 출발지` 아래 카드 2개가 **응답 순서 그대로** `회사` → `집` 순으로 보이고, 각 카드에 별칭과 주소가 보인다. 목록 아래 `출발지 추가` 버튼이 1개 있다

☐ AC-1-3 (범위: 통합):
Given `GET /api/me/places`가 `{ places: [] }`를 반환한다
When 마이페이지를 렌더한다
Then 카드는 0개이고 `출발지 추가` 버튼 1개만 보인다 (`89:3480` 빈 상태)

☐ AC-1-4 (범위: 통합):
Given `GET /api/me/places`가 500을 반환한다
When 마이페이지를 렌더한다
Then `결과를 불러오지 못했어요`와 `다시 시도하기` 버튼이 보이고, `다시 시도하기`를 누르면 목록을 다시 요청한다(요청 2회). 닉네임·도움말 영역은 그대로 보인다

☐ AC-1-5 (범위: 통합):
Given 저장된 출발지 카드 `집`이 보인다
When 카드를 탭한다
Then 화면이 바뀌지 않는다 (수정·삭제는 범위 밖)

---

## Issue 2 (#306): [feat] 저장된 출발지 추가 — 검색 → 이름 → 저장

### 설명

회원이 마이페이지에서 주소를 검색해 `집`·`회사`·직접 입력한 이름으로 저장한다. 저장하면 마이페이지 목록 맨 위에 나타난다.

### 구현 범위

- `entities/place/ui/place-search-view.tsx` — `onSelect(place, result)` 두 번째 인자로 원본 검색 결과 전달 (기존 호출부 변경 없음)
- `features/saved-place/add-saved-place/` (새 slice)
  - `model/add-saved-place-draft.ts` — 검색에서 고른 결과를 이름 화면까지 들고 가는 store
  - `model/to-save-place-request.ts` — `(result, label) → SavePlaceRequest` 순수 함수
  - `model/saved-place-label.ts` — 칩 선택 → `{ alias, category }`, `canSave` 판정 순수 함수
  - `ui/saved-place-label-form.tsx` — 주소·칩 3개·직접 입력 필드·`저장`
- `app/(protected)/mypage/departure/search/page.tsx`, `label/page.tsx` — placeholder 교체
- 저장 성공 시 `/api/me/places` 무효화 후 `/mypage`로 `replace`

### 완료 조건 (Acceptance Criteria)

☐ AC-2-1 (범위: 단위):
Given 칩 `집` 선택
When `toSavedPlaceLabel({ chip: 'HOME' })`
Then `{ alias: '집', category: 'HOME' }`, `canSave === true`. `회사`는 `{ alias: '회사', category: 'WORK' }`

☐ AC-2-2 (범위: 단위):
Given 칩 `직접 입력` 선택, 입력값 `'  모여네 집  '`
When `toSavedPlaceLabel({ chip: 'OTHER', customName: '  모여네 집  ' })`
Then `{ alias: '모여네 집', category: 'OTHER' }`, `canSave === true`. 입력값 `'   '`이면 `canSave === false`, 31자면 `canSave === false`

☐ AC-2-3 (범위: 단위):
Given 검색 결과 `{ type: 'PLACE', displayName: '강남파이낸스센터', address: '서울 강남구 테헤란로 152', roadAddress: '서울 강남구 테헤란로 152', jibunAddress: '서울 강남구 역삼동 737', latitude: 37.500028, longitude: 127.036502 }`와 라벨 `{ alias: '회사', category: 'WORK' }`
When `toSavePlaceRequest(result, label)`
Then 위 필드를 그대로 복사하고 `alias: '회사'`, `category: 'WORK'`를 더한 요청이 된다

☐ AC-2-4 (범위: 통합):
Given 마이페이지 출발지 검색 화면에서 `합정역` 검색 결과 `합정역 2호선`(`서울 마포구 양화로 지하 55`)이 보인다
When 결과를 탭한다
Then 출발지 이름 화면으로 이동하고 `출발지 이름을 선택해주세요`, 주소 `서울 마포구 양화로 지하 55`, 칩 `집`·`회사`·`직접 입력`이 보이며 `저장`은 비활성이다

☐ AC-2-5 (범위: 통합):
Given 출발지 이름 화면
When `직접 입력` 칩을 누른다
Then `출발지 이름` 입력 필드가 나타나고 `저장`은 비활성이다. `모여네 집`을 입력하면 `저장`이 활성화된다

☐ AC-2-6 (범위: 통합):
Given 출발지 이름 화면에서 `집`을 선택했다
When `저장`을 누르고 `POST /api/me/places`가 201을 반환한다
Then 요청 본문의 `alias === '집'`, `category === 'HOME'`이고 `/mypage`로 replace 이동한다. 토스트는 없다

☐ AC-2-7 (범위: 통합):
Given 출발지 이름 화면에서 `회사`를 선택했다
When `저장`을 누르고 `POST /api/me/places`가 500을 반환한다
Then `출발지 저장에 실패했어요.` 토스트가 뜨고 이름 화면에 머문다. `저장`은 다시 누를 수 있다

☐ AC-2-8 (범위: 통합):
Given 검색에서 결과를 고르지 않고 `/mypage/departure/label`에 바로 들어왔다
When 화면을 렌더한다
Then `/mypage`로 replace 이동한다

☐ AC-2-9 (범위: 통합):
Given 저장 요청이 진행 중이다
When `저장`을 한 번 더 누른다
Then `POST`는 1회만 나간다

---

## Issue 3 (#307): [feat] 출발지 검색 화면에서 저장된 출발지 고르기

### 설명

회원이 모임 참여·생성·응답 수정에서 출발지를 고를 때, 검색어를 치기 전 저장된 출발지를 한 번 탭해 고른다. 게스트에게는 보이지 않는다.

### 구현 범위

- `entities/place/ui/place-search-view.tsx` — `idleContent?: ReactNode`. 검색어가 비어 있으면 안내 문구 대신 렌더
- `entities/place/model/to-departure-draft.ts` — `SavedPlace → DepartureDraft` (`name` = `displayName` → `address` 폴백)
- `entities/place/ui/saved-place-picker.tsx` — `저장된 출발지` 제목 + 목록 + 0개 빈 상태. 조회 실패 시 아무것도 그리지 않는다
- 호출부 3곳: `_pages/invite-participation/ui/departure-search-page.tsx`, `_pages/meeting-edit-response/ui/edit-departure-search-page.tsx`, `features/meeting/create-meeting/ui/departure-search-route.tsx` — 회원이면 `idleContent`에 picker

### 완료 조건 (Acceptance Criteria)

☐ AC-3-1 (범위: 단위):
Given `{ alias: '집', displayName: '성산로 128', address: '서울특별시 마포구 성산로 128', latitude: 37.56, longitude: 126.9 }`
When `toDepartureDraft`
Then `{ name: '성산로 128', address: '서울특별시 마포구 성산로 128', latitude: 37.56, longitude: 126.9 }` — **별칭 `집`은 name에 들어가지 않는다**. `displayName`이 빈 문자열이면 `name`은 주소

☐ AC-3-2 (범위: 통합):
Given `PlaceSearchView`에 `idleContent={<p>저장 영역</p>}`
When 검색어가 빈 상태로 렌더한다
Then `저장 영역`이 보이고 `서울·경기 내 출발지를 검색해주세요`는 보이지 않는다. `합`을 입력하면 `저장 영역`이 사라진다. `idleContent`가 없으면 기존 안내 문구가 보인다

☐ AC-3-3 (범위: 통합):
Given 로그인 회원, `GET /api/me/places`가 `집`(`서울특별시 마포구 성산로 128`)·`회사` 2개를 반환한다
When 참여 출발지 검색 화면을 연다
Then `저장된 출발지` 아래 카드 2개가 보인다

☐ AC-3-4 (범위: 통합):
Given 위 화면
When `집` 카드를 탭한다
Then 검색 결과를 고른 것과 같은 다음 화면으로 이동하고, 선택된 출발지 이름이 `성산로 128`이다

☐ AC-3-5 (범위: 통합):
Given 로그인 회원, `GET /api/me/places`가 `{ places: [] }`
When 참여 출발지 검색 화면을 연다
Then `저장된 출발지가 없어요`와 `출발지는 마이페이지에서 저장할 수 있어요`가 보인다

☐ AC-3-6 (범위: 통합):
Given 게스트(초대 코드로 참여, Access Token 없음)
When 참여 출발지 검색 화면을 연다
Then `저장된 출발지` 영역이 없고 `GET /api/me/places`는 0회 요청된다. 기존 안내 `서울·경기 내 출발지를 검색해주세요`가 보인다

☐ AC-3-7 (범위: 통합):
Given 로그인 회원, `GET /api/me/places`가 500
When 참여 출발지 검색 화면을 연다
Then `저장된 출발지` 영역도 오류 문구도 없다. 검색창에 `합정역`을 입력하면 검색 결과가 정상으로 보인다

☐ AC-3-8 (범위: 통합):
Given 로그인 회원이 모임 생성 방장 출발지 검색 / 응답 수정 출발지 검색 화면을 연다
When 저장된 출발지 1개가 있다
Then 두 화면 모두 카드 1개가 보인다

☐ AC-3-9 (범위: 통합):
Given 마이페이지 출발지 추가 검색 화면(Issue 2)
When 렌더한다
Then `저장된 출발지` 영역이 없다

---

## Issue 4 (#308): [feat] 모임 대표 사진 자르기

### 설명

모임장이 대표 사진을 고르면 카드에 보일 부분을 직접 잘라 정한다. 자르기 화면은 프로필 사진도 함께 쓸 수 있게 만든다.

### 구현 범위

- 의존성: `react-easy-crop` (`apps/web`)
- `shared/lib/image-crop.ts` — `PixelArea` 타입, `toOutputSize(area, maxEdge)` 순수 함수, `cropImage(src, area, options): Promise<string>`(canvas)
- `shared/ui/image-cropper/` — `ImageCropper({ imageSrc, aspect, shape, onCancel, onComplete })`. 라이브러리 import는 이 폴더에서만. 전체 화면, 하단 `취소`·`완료`
- `features/meeting/create-meeting/model/use-cover-image-picker.ts` — 고른 뒤 바로 draft에 쓰지 않고 자르기 단계를 거친다. `COVER_IMAGE_ASPECT = 5 / 3`
- `features/meeting/create-meeting/ui/cover-step.tsx` — 자르기 화면 표시

### 완료 조건 (Acceptance Criteria)

☐ AC-4-1 (범위: 단위):
Given `area = { x: 0, y: 0, width: 2400, height: 1440 }`, `maxEdge = 1440`
When `toOutputSize(area, 1440)`
Then `{ width: 1440, height: 864 }`. `area`가 `{ width: 640, height: 384 }`이면 확대하지 않고 `{ width: 640, height: 384 }`

☐ AC-4-2 (범위: 단위):
Given `area = { width: 1000, height: 1000 }`, `maxEdge = 1440`
When `toOutputSize`
Then `{ width: 1000, height: 1000 }` (정수, 비율 유지)

☐ AC-4-3 (범위: 통합):
Given `ImageCropper`에 `imageSrc`, `aspect = 5 / 3`
When 렌더한다
Then `취소`·`완료` 버튼이 보이고, 자르기 영역의 aria-label이 `사진 자르기 영역`이다

☐ AC-4-4 (범위: 통합):
Given `ImageCropper`
When `완료`를 누른다
Then `onComplete`가 `{ x, y, width, height }` 숫자 4개를 가진 객체로 1회 호출된다. `취소`를 누르면 `onCancel`이 1회 호출되고 `onComplete`는 0회

☐ AC-4-5 (범위: 통합):
Given 모임 생성 대표 사진 단계, 대표 사진 없음
When 사진을 고른다
Then 자르기 화면이 뜨고, 이 시점에 draft `coverImage`는 아직 `null`이다

☐ AC-4-6 (범위: 통합):
Given 자르기 화면
When `완료`를 누른다
Then 자르기 화면이 닫히고 draft `coverImage`가 자른 결과(`data:image/jpeg`로 시작)로 바뀌며 미리보기에 보인다

☐ AC-4-7 (범위: 통합):
Given 이미 대표 사진 A가 있고 새 사진을 골라 자르기 화면이 떴다
When `취소`를 누른다
Then 자르기 화면이 닫히고 draft `coverImage`는 A 그대로다

☐ AC-4-8 (범위: 통합):
Given 기존 `use-cover-image-picker` 테스트
When 이 이슈 변경 후 실행한다
Then 권한 거부·불러오기 실패·형식 오류 토스트 문구가 바뀌지 않고 전부 통과한다

---

## Issue 5 (#309): [feat] 프로필 사진 등록·표시

### 설명

회원이 마이페이지 아바타의 카메라 배지를 눌러 앨범 사진을 고르고 1:1로 잘라 프로필 사진으로 등록한다. 등록한 사진은 마이페이지 아바타에 보인다.

### 구현 범위

- `shared/model/use-pick-image.ts` — `usePickImage({ onPick, onError })`. features끼리는 import할 수 없어 shared에 둔다. `useCoverImagePicker`의 고르기 부분(앱 `PICK_IMAGE` / 브라우저 파일 입력 / 사유별 토스트)을 옮긴다. `useCoverImagePicker`는 이걸 쓰도록 바꾼다(동작 불변)
- `features/profile-image/` (새 slice)
  - `api/use-profile-image.ts` — blob 조회 → object URL, 404 → `null`, revoke 관리
  - `api/use-upload-profile-image.ts` — `PUT` multipart(JPEG), 성공 시 쿼리 데이터 즉시 교체(재조회하지 않음)
  - `ui/profile-image-editor.tsx` — 아바타(84px) + 카메라 배지 버튼 + 자르기(1:1, round)
- `app/(protected)/mypage/page.tsx` — `Avatar` 자리를 `ProfileImageEditor`로

### 완료 조건 (Acceptance Criteria)

☐ AC-5-1 (범위: 단위):
Given `GET /api/users/me/profile-image`가 404
When `useProfileImage`를 렌더한다
Then `imageUrl === null`

☐ AC-5-2 (범위: 단위):
Given 200 JPEG blob
When `useProfileImage`
Then `imageUrl`이 `blob:`으로 시작한다. 언마운트하면 `URL.revokeObjectURL`이 그 URL로 1회 호출된다

☐ AC-5-3 (범위: 통합):
Given 프로필 사진 404
When 마이페이지를 렌더한다
Then 기본 아바타 아이콘과 `프로필 사진 변경` 버튼(카메라 배지)이 보인다

☐ AC-5-4 (범위: 통합):
Given 프로필 사진 있음(200)
When 마이페이지를 렌더한다
Then 아바타 이미지의 `src`가 `blob:`으로 시작한다

☐ AC-5-5 (범위: 통합):
Given 브라우저 경로, 카메라 배지를 눌러 `photo.png`를 골랐다
When 파일 입력이 바뀐다
Then 1:1 원형 자르기 화면이 뜬다

☐ AC-5-6 (범위: 통합):
Given 자르기 화면
When `완료`를 누르고 `PUT /api/users/me/profile-image`가 204
Then 요청은 `multipart/form-data`의 `image` 파트 1개(`image/jpeg`)이고, 아바타가 방금 자른 사진으로 바뀐다. 토스트 없음

☐ AC-5-7 (범위: 통합):
Given 프로필 사진 A가 보이는 상태에서 새 사진을 잘랐다
When `PUT`이 413을 반환한다
Then `프로필 사진 변경에 실패했어요.` 토스트가 뜨고 아바타는 A 그대로다

☐ AC-5-8 (범위: 통합):
Given 업로드 진행 중
When 카메라 배지를 다시 누른다
Then 배지가 비활성이라 사진 선택이 열리지 않는다

☐ AC-5-9 (범위: 통합):
Given 자르기 화면
When `취소`를 누른다
Then `PUT`은 0회, 아바타는 그대로다

☐ AC-5-10 (범위: 통합):
Given 기존 모임 생성 대표 사진 테스트(#4 포함)
When `usePickImage` 추출 후 실행한다
Then 전부 통과한다 (동작 불변)

---

## Issue 6 (#312): [feat] 저장된 출발지 최대 3개 제한

### 설명

회원이 출발지를 최대 3개까지만 저장할 수 있다. 3개를 채우면 추가할 때 이유를 알려 주고 막는다.

### 구현 범위

- `entities/place/model/saved-place-limit.ts` — 최대 개수 상수, 도달 판정 순수 함수
- `widgets/mypage/ui/saved-place-section.tsx` — 3개 이상이면 `출발지 추가`가 이동하지 않고 토스트
- `_pages/saved-place-add/ui/saved-place-search-page.tsx` — 주소로 바로 들어와도 막는다

### 완료 조건 (Acceptance Criteria)

☐ AC-6-1 (범위: 단위):
Given 저장 개수 2 / 3 / 4
When 최대 도달을 판정한다
Then false / true / true

☐ AC-6-2 (범위: 통합):
Given 저장된 출발지 3개
When 마이페이지에서 `출발지 추가`를 누른다
Then `출발지는 최대 3개까지 저장할 수 있어요` 토스트가 뜨고 검색 화면으로 이동하지 않는다

☐ AC-6-3 (범위: 통합):
Given 저장된 출발지 2개
When 마이페이지를 연다
Then `출발지 추가`는 `/mypage/departure/search` 링크다

☐ AC-6-4 (범위: 통합):
Given 이미 4개를 저장한 회원
When 마이페이지를 연다
Then 카드 4개가 모두 보이고 추가만 막힌다

☐ AC-6-5 (범위: 통합):
Given 저장된 출발지 3개
When `/mypage/departure/search`로 바로 들어온다
Then 같은 토스트가 뜨고 `/mypage`로 replace한다

☐ AC-6-6 (범위: 통합):
Given 저장 목록 조회가 500
When `/mypage/departure/search`를 연다
Then 막지 않고 검색 화면이 그대로 보인다

### 확인 필요

- 문구 `출발지는 최대 3개까지 저장할 수 있어요` — 기획 (시안에 3개 상태 없음)
- 서버도 3개로 제한하는지, 초과 시 에러 코드 — 서버. 동시 저장은 프론트만으로 막을 수 없다

### 의존성

- 선행: #305, #306

---

## Issue 7 (#313): [feat] 저장된 출발지 삭제

### 설명

회원이 마이페이지에서 저장된 출발지를 삭제한다. 시안: `95:4166`(케밥) · `95:4228`(바텀시트) · `95:4292`(확인창)

### 구현 범위

- 카드 오른쪽 케밥 버튼 — `SavedPlaceCard`의 `trailing` 슬롯 사용
- 바텀시트 — `수정`은 수정 이슈에서 붙인다
- `features/saved-place/delete-saved-place/` — 확인창, `DELETE /api/me/places/{id}`, 목록 무효화

### 완료 조건 (Acceptance Criteria)

☐ AC-7-1 (범위: 통합):
Given 저장된 출발지 `집`
When 카드의 케밥을 누른다
Then 바텀시트에 `삭제`가 보인다

☐ AC-7-2 (범위: 통합):
Given 바텀시트가 열려 있다
When `삭제`를 누른다
Then `출발지를 삭제할까요?` 확인창에 `취소`·`삭제`가 보이고 `DELETE`는 0회다

☐ AC-7-3 (범위: 통합):
Given `집`(id 1)의 확인창
When `삭제`를 누르고 204를 받는다
Then `DELETE /api/me/places/1`이 1회 나가고 목록에서 `집`이 사라진다

☐ AC-7-4 (범위: 통합):
Given 확인창
When `취소`를 누른다
Then `DELETE`는 0회이고 `집`이 그대로 보인다

☐ AC-7-5 (범위: 통합):
Given 확인창
When `삭제`가 500으로 실패한다
Then 토스트가 뜨고 `집`이 그대로 보인다

☐ AC-7-6 (범위: 통합):
Given 삭제 요청 진행 중
When `삭제`를 다시 누른다
Then `DELETE`는 1회다

### 확인 필요

- 삭제 실패 토스트 문구 — 기획 (시안 없음)

### 의존성

- 선행: #305

---

## Issue 8 (#314): [feat] 저장된 출발지 수정

### 설명

회원이 저장된 출발지의 이름과 분류(집·회사·직접 입력)를 바꾼다. 주소는 바꾸지 않는다. 시안: `95:4228`(바텀시트) · `95:4356`(이름 화면)

### 구현 범위

- 바텀시트에 `수정` 추가
- 출발지 이름 화면(#306)을 현재 값이 채워진 상태로 재사용
- `PATCH /api/me/places/{id}`, 목록 무효화

### 범위 밖

- 주소 수정 — 시안의 주소 카드는 누를 수 없고 서버도 위치 변경은 삭제 후 재저장을 안내한다. 드문 경우라 삭제 → 추가로 해결한다

### 완료 조건 (Acceptance Criteria)

☐ AC-8-1 (범위: 통합):
Given `{ alias: '모여네 집', category: 'OTHER', address: '서울특별시 마포구 성산로 128' }`
When 바텀시트에서 `수정`을 누른다
Then 이름 화면에 주소, 선택된 `직접 입력` 칩, 입력값 `모여네 집`이 보인다

☐ AC-8-2 (범위: 통합):
Given 위 화면
When `회사` 칩을 고르고 `저장`을 눌러 성공한다
Then 마이페이지로 돌아가고 카드의 이름과 아이콘이 모두 회사로 바뀐다

☐ AC-8-3 (범위: 통합):
Given 위 화면
When 저장이 500으로 실패한다
Then 토스트가 뜨고 화면에 머문다

### 막힌 것

- 🔴 서버 `PATCH`가 지금은 `alias`만 바꾼다. `category`도 바꿀 수 있어야 AC-8-2가 된다
- 수정 실패 토스트 문구 — 기획

### 의존성

- 선행: #306, 삭제 이슈(케밥·바텀시트), 서버 `PATCH` 확장

---

## 확인 필요 (비차단)

- ⚠️ 임시 문구: `출발지 저장에 실패했어요.` · `프로필 사진 변경에 실패했어요.` · 프로필용 사진 선택 실패 문구 — 기획
- 용도 아이콘 3종 에셋 — Figma에서 export 가능 여부
- `프로필 사진 변경`(카메라 배지 aria-label)·`사진 자르기 영역` — 접근성용 이름, 화면 노출 없음
- `Avatar`는 이미 `imageUrl` prop이 있다 — PRD ADR-4의 "prop 추가"는 불필요(구현 시 확인)
