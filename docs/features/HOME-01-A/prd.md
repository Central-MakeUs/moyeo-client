# HOME-01-A · 마이페이지 확장 PRD

> 요구사항 원문 `spec-fixed.md`(2026-12-11 확정). 서버 요청 `server-requests.md`.
> 이 문서만 보면 기능의 목적·흐름·기술 결정·범위를 알 수 있게 한다.

## 1. 개요

회원이 자주 쓰는 출발지를 마이페이지에 저장해 두고, 모임 출발지를 고를 때 검색 없이 바로 고른다.
프로필 사진을 앨범에서 골라 등록한다. 프로필·모임 대표 사진은 고른 뒤 잘라서 올린다.

| 하위 기능 | 요지                                                                                |
| --------- | ----------------------------------------------------------------------------------- |
| F1        | 마이페이지 저장된 출발지 목록 · 추가(검색 → 이름 → 저장)                            |
| F2        | 출발지 검색 화면 3곳(참여·생성·응답 수정)에서 검색 전 저장된 출발지 고르기 — 회원만 |
| F3        | 프로필 사진 등록·교체, 마이페이지 아바타에 표시                                     |
| F4        | 사진 자르기 — 프로필 1:1, 대표 사진 5:3. 로직/UI 분리                               |

## 2. 사용자 스토리

- **US-1** 회원으로서, 마이페이지에서 `+ 출발지 추가`로 주소를 검색하고 `집`·`회사`·직접 입력한 이름을 붙여 저장하고 싶다.
- **US-2** 회원으로서, 저장한 출발지가 마이페이지에 최신순으로 보이길 원한다. 없으면 추가 버튼만 보인다.
- **US-3** 회원으로서, 모임 참여·생성·응답 수정에서 출발지를 고를 때 검색어를 치기 전 저장된 출발지를 한 번 탭해 고르고 싶다.
- **US-4** 게스트로서, 저장된 출발지 영역 없이 지금처럼 검색만 쓴다.
- **US-5** 회원으로서, 아바타의 카메라 배지를 눌러 앨범 사진을 고르고, 얼굴이 가운데 오도록 잘라 프로필 사진으로 쓰고 싶다.
- **US-6** 모임장으로서, 대표 사진을 고른 뒤 카드에 보일 부분을 직접 잘라 정하고 싶다.

## 3. 기술 결정

> **선택: 안 1** (2026-12-11). 3안 비교는 §3-1~3-3에 남긴다.

### ADR-1 · 저장된 출발지는 `entities/place`에 두고, 검색 화면에는 슬롯으로 넣는다

**Context** — 검색 화면(`PlaceSearchView`)은 `entities/place`에 있고 참여·생성·응답 수정이 함께 쓴다. 저장된 출발지는 회원만 보여야 하는데 회원 여부는 `entities/session`이 안다. entity끼리는 서로 import할 수 없다.

**Decision**

- 저장된 출발지(조회 훅 `useSavedPlacesQuery`, 카드 `SavedPlaceCard`, 목록 `SavedPlaceList`, 변환 `toDepartureDraft`)는 **`entities/place` 안에** 둔다. 저장된 출발지도 장소이고, `DepartureDraft`가 이미 여기 있다
- `PlaceSearchView`에 `idleContent?: ReactNode`를 추가한다. 검색어가 비어 있을 때 기존 안내(`서울·경기 내 출발지를 검색해주세요`) **대신** 이 내용을 그린다. 없으면 지금과 같다
- 회원 여부 판단과 조립은 호출부(`_pages/invite-participation`, `_pages/meeting-edit-response`, `features/meeting/create-meeting`)가 한다. 생성 위저드는 항상 회원이다
- 저장된 출발지를 고르면 `toDepartureDraft(saved)` → 기존 `onSelect`. **`name`은 별칭이 아니라 `displayName`** — 모임의 다른 사람에게 "집"이 아니라 장소 이름이 보여야 한다
- 마이페이지 추가 흐름은 저장 요청에 `type`·`roadAddress`·`jibunAddress`가 필요하다. `onSelect`에 두 번째 인자로 원본 검색 결과(`Result`)를 함께 넘긴다. 기존 호출부는 무시하면 된다

**Alternatives**

- 별도 `entities/saved-place`: `DepartureDraft`가 `entities/place`에 있어 cross-entity import가 생긴다(`@x` 필요). 이득 없이 경계만 복잡해진다
- `PlaceSearchView`에 `isMember` prop + 내부 조회(안 3): 표시 컴포넌트가 조회 책임까지 갖고, 마이페이지 추가 화면처럼 "회원이지만 숨김"인 경우를 또 prop으로 풀어야 한다

**Consequences**

- ➕ 검색 화면은 무엇이 들어오는지 모른다 → 나중에 "최근 검색" 같은 다른 검색 전 내용도 같은 슬롯에 넣을 수 있다
- ➕ 수정·삭제는 `SavedPlaceCard`의 동작 슬롯(`trailing`)과 같은 query key 무효화로 붙인다
- ➖ 호출부 3곳에 같은 조립 코드(회원이면 목록)가 반복된다. 3곳이라 추상화하지 않는다
- ➖ `onSelect` 시그니처가 넓어진다(두 번째 인자)

### ADR-2 · 자르기는 `react-easy-crop`을 `shared/ui/image-cropper`에 가두고, 출력은 우리 순수 함수로

**Context** — 시안이 없고 마감이 1주다. WebView에서 드래그·핀치·확대 제한이 매끄러워야 한다. 시안이 오면 UI만 바꿀 수 있어야 한다(spec §3-4).

**Decision**

- `react-easy-crop`(MIT, 의존성 1개)을 `apps/web`에 추가한다. **`shared/ui/image-cropper` 밖에서 import하지 않는다**
- `ImageCropper` props: `imageSrc`, `aspect`, `shape: 'rect' | 'round'`, `onCancel`, `onComplete(area)`. 라이브러리 타입은 밖으로 내보내지 않는다(`area`는 우리 타입 `PixelArea {x,y,width,height}`)
- 출력 `cropImage(src, area, { maxEdge: 1440, quality: 0.85 }) → Promise<string>`(JPEG data URL)는 `shared/lib/image-crop`. 픽셀 영역·출력 크기 계산(`toOutputSize`)은 DOM 없는 순수 함수로 분리해 단위 테스트한다
- 비율 상수: `PROFILE_IMAGE_ASPECT = 1`, `COVER_IMAGE_ASPECT = 5 / 3` — 각 기능의 `model/`에 둔다

**Alternatives**

- 자체 구현(안 2): 핀치 중심점·경계 클램프·관성을 마감 안에 맞추기 어렵고 jsdom에서 검증이 거의 안 된다
- 네이티브 자르기(안 3): 스토어 빌드 필요, iOS 기본 편집은 정사각형만
- `react-image-crop`: 자르기 상자를 사용자가 늘리는 방식이라 "고정 프레임 + 사진 이동" UX가 아니다

**Consequences**

- ➕ 시안이 오면 `ImageCropper` 내부(오버레이·버튼·배치)만 바꾼다. 호출부·출력 로직은 그대로
- ➕ 라이브러리를 바꿔도 `PixelArea` 계약만 지키면 된다
- ➖ 의존성 1개 추가(번들 약 +10KB 추정 — 구현 후 `next build` 출력으로 확인)
- ➖ 라이브러리 기본 스타일 일부를 덮어써야 한다. 토큰 클래스로 덮되, 안 되는 부분은 근거와 함께 남긴다

### ADR-3 · 사진 고르기를 `shared/model`로 올리고 위저드 draft에서 떼어 낸다

**Context** — `useCoverImagePicker`(앱=`PICK_IMAGE`, 브라우저=숨은 파일 입력, 사유별 토스트)가 `features/meeting/create-meeting`에 있고 결과를 위저드 draft에 직접 쓴다. 프로필도 같은 경로가 필요하다. features끼리는 import할 수 없다.

**Decision**

- `shared/model/use-pick-image.ts`: `usePickImage({ onPick, onError })` → `{ isPicking, fileInputRef, pick, handleFileChange }`. 결과(data URL)와 실패 사유는 콜백으로 넘기고, 문구는 호출부가 정한다
- 고른 뒤 자르기 화면을 띄우는 것은 각 기능의 책임이다: `create-meeting`의 `useCoverImagePicker`는 `usePickImage` → `ImageCropper`(5:3) → draft. 프로필은 `features/profile-image`가 `usePickImage` → `ImageCropper`(1:1, round) → 업로드
- 기존 `useCoverImagePicker`의 동작·문구는 그대로다(테스트로 고정)

**Alternatives**

- `features/pick-image`에 두기(처음 결정, 2026-12-17 변경): `create-meeting`도 features라 import할 수 없다
- 프로필에 복사: 같은 함정(취소 감지·권한 사유 분기)을 두 번 유지하게 된다

**Consequences**

- ➕ 자르기가 끼어들 자리가 "고른 직후" 한 곳으로 정해진다
- ➖ 기존 위저드 커버 단계의 리팩터가 이번 범위에 들어온다. 동작 불변을 기존 테스트로 확인해야 한다

### ADR-4 · 프로필 사진은 blob으로 받아 object URL로 표시한다

**Context** — `GET /api/users/me/profile-image`는 인증이 필요한 바이너리이고, 없으면 404다. `<img src>`에는 Authorization 헤더를 실을 수 없다.

**Decision**

- `features/profile-image`: `useProfileImage`가 `customInstance`(responseType `blob`)로 받아 `URL.createObjectURL`. 404는 오류가 아니라 `null`(기본 아바타). 언마운트·교체 시 `revokeObjectURL`
- 업로드 `PUT`(multipart `image`, JPEG) 성공 → 방금 자른 blob을 쿼리 데이터에 넣는다. 주소가 같아 다시 조회하면 캐시된 옛 사진이 올 수 있으므로 재조회하지 않는다
- orval 재생성으로 `getProfileImage`·`putProfileImage`(이름은 생성 결과대로)를 받는다. 바이너리 응답 타입이 맞지 않으면 생성 훅 대신 생성 함수 + 직접 `useQuery`
- `Avatar`는 이미 `imageUrl?` prop이 있다(없거나 로드 실패 시 아이콘). 그대로 쓴다

**Alternatives**

- 서버가 URL을 주게 하기(P1): 가장 낫지만 서버 작업이라 이번 마감에 기대할 수 없다. 오면 이 훅만 바꾼다
- 쿠키 인증으로 `<img src>` 직접: 인증이 Bearer 토큰 방식이라 불가

**Consequences**

- ➕ 서버 변경 없이 동작한다
- ➖ 마이페이지 진입마다 사진 바이너리를 받는다(쿼리 캐시가 살아 있는 동안은 재사용). 다른 화면으로 넓히려면 P1이 필요하다
- ➖ object URL 수명 관리가 필요하다

### 3-0. 정해야 할 것

| #   | 결정                                    | 왜 문제인가                                                                                                         |
| --- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| D1  | 저장된 출발지를 검색 화면에 어떻게 넣나 | `PlaceSearchView`는 `entities/place`. 회원 여부는 `entities/session`, 저장 목록 조회는 API — entity끼리 import 금지 |
| D2  | 자르기를 무엇으로 만드나                | 시안 없음, 마감 1주. WebView에서 드래그·핀치가 매끄러워야 하고, UI는 나중에 갈아 끼운다                             |
| D3  | 사진 선택 훅을 어디에 두나              | `useCoverImagePicker`가 `features/meeting/create-meeting`에 있고 위저드 draft에 묶여 있다. 프로필과 공유해야 한다   |
| D4  | 프로필 사진을 어떻게 표시하나           | 조회가 인증 필요 바이너리(`GET`, 없으면 404) — `<img src>`에 토큰을 실을 수 없다                                    |

### 3-1. 3안

**안 1 — 슬롯 주입 + 크롭 라이브러리(`react-easy-crop`)**

- D1: `PlaceSearchView`에 `idleContent?: ReactNode` 슬롯. 새 `entities/saved-place`가 목록 조회 훅·카드·목록 UI를 갖는다. 각 호출부(`_pages`/`features`)가 회원이면 `<SavedPlaceList onSelect>`를 슬롯에 넣는다
- D2: `react-easy-crop`(6.2.5, 의존성 `normalize-wheel` 1개)이 드래그·핀치·확대 제한을 맡고 `croppedAreaPixels`를 준다. 그 픽셀 영역을 이미지로 만드는 건 우리 순수 함수(`shared/lib/image-crop`). 라이브러리는 `shared/ui/image-cropper` 안에만 감싼다
- D3: 선택 로직을 `features/pick-image`로 올려 draft에서 떼어 낸다(결과를 콜백으로 반환)
- D4: `entities/session` 옆 `features/profile-image`에서 blob 조회 → object URL

**안 2 — 슬롯 주입 + 자체 구현 크롭**

- D1·D3·D4: 안 1과 같다
- D2: Pointer Events로 드래그·핀치·배율 제한을 직접 구현. 좌표 계산은 순수 함수, 출력은 canvas

**안 3 — 검색 화면이 직접 조회 + 네이티브 크롭**

- D1: `PlaceSearchView`가 `isMember` prop을 받아 내부에서 저장 목록을 조회·표시
- D2: 네이티브에서 자른다(`expo-image-manipulator` + 자체 화면 또는 `ImagePicker allowsEditing`). 웹은 결과만 받는다
- D3: 네이티브 `PICK_IMAGE`에 `aspect` 파라미터 추가, 브라우저 경로는 자르기 없음
- D4: 안 1과 같다

### 3-2. 비교

| 기준               | 안 1 슬롯 + 라이브러리                                                                               | 안 2 슬롯 + 자체 구현                                    | 안 3 내부 조회 + 네이티브                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 1 데이터 구조      | `SavedPlace` → `DepartureDraft` 변환 순수 함수. 자르기 결과 `{x,y,width,height}` 픽셀 영역           | 같음 + 변환 행렬 상태                                    | 같음, 자르기 결과는 네이티브가 만든 data URL                                 |
| 2 API 변경점       | orval 재생성(profile-image 2개). 저장 목록 `findAll`·`save` 사용                                     | 같음                                                     | 같음 + **브릿지 메시지 변경**(`PICK_IMAGE` aspect)                           |
| 3 상태관리         | Query: `/api/me/places`, `/api/users/me/profile-image`. 자르기는 컴포넌트 로컬                       | 같음 + 제스처 상태 직접 관리                             | Query 같음. 자르기 상태 없음                                                 |
| 4 핵심 동작        | 라이브러리가 제스처·확대 제한(`restrictPosition`) 보장                                               | 핀치 중심점·관성·경계 클램프를 직접 맞춰야 한다          | iOS `allowsEditing`은 **정사각형만** — 5:3 불가 → 자체 네이티브 화면 필요    |
| 5 컴포넌트         | `PlaceSearchView` 슬롯 1개, `entities/saved-place` 신설, `shared/ui/image-cropper`, 마이페이지 2화면 | 같음                                                     | `PlaceSearchView`에 조회 로직, 네이티브 크롭 화면                            |
| 6 기존 패턴 일관성 | 슬롯은 `TopAppBar leading/trailing`과 같은 관례. entity 경계 유지                                    | 같음                                                     | entity가 회원 여부를 알아야 해 경계가 흐려진다                               |
| 7 테스트 용이성    | 자르기 출력은 순수 함수로 검증. 제스처는 라이브러리 몫                                               | 제스처 로직 테스트가 jsdom에서 어렵다(PointerEvent·좌표) | 웹 테스트는 쉽지만 핵심이 네이티브라 Vitest 밖                               |
| 8 FSD 경계         | entity 간 import 없음, 조립은 상위 레이어                                                            | 같음                                                     | `entities/place`가 회원 여부를 prop으로만 받으면 가능하나 조회 책임이 섞인다 |
| 9 디자인 토큰      | 프레임·오버레이를 우리 클래스로 스타일. 라이브러리 기본 CSS 일부 덮어씀                              | 전부 우리 클래스                                         | 네이티브 화면은 웹 토큰을 못 쓴다                                            |
| 10 배포            | **웹만 — 바로 배포**                                                                                 | 웹만                                                     | **스토어 빌드 필요**(1.0.2 심사 중) — 마감 불가                              |
| 비용(마감 1주)     | 작음                                                                                                 | 큼(제스처 품질 맞추기)                                   | 큼 + 빌드 대기                                                               |

### 3-3. 추천

**안 1.** 마감 안에 제스처 품질을 보장하는 유일한 안이다. 라이브러리는 `shared/ui/image-cropper` 한 곳에만 갇히고 출력 계산은 우리 순수 함수라, 시안이 와도 감싼 컴포넌트만 바꾸면 된다. 안 3은 스토어 빌드가 필요해 이번 마감에 불가능하다.

## 4. Out of Scope

- 저장된 출발지 **수정·삭제** UI (API는 있음. 디자이너 회신 후 별도 이슈)
- 저장된 출발지 개수 제한·중복 검사 (서버 정책 따름)
- 마이페이지 출발지 추가 화면의 저장된 출발지 목록 (시안 `89:3908`에 없음)
- **현재 위치로 찾기** — 버튼 포함. 브릿지 2단계 후 #260 흐름 재사용
- 카메라 촬영, 프로필 사진 삭제(기본으로 되돌리기)
- 마이페이지 큰 아바타 외의 프로필 사진 표시 (홈 상단바·참여자 목록·모임 현황) — 서버 P1·P3 이후
- 이미 만든 모임의 대표 사진 교체·삭제 화면
- 자르기 회전·필터·자유 비율·되돌리기, 자르기 화면 시안 반영 (시안 오면 별도 이슈)
- 네이티브 변경 (`PICK_IMAGE` 계약·`pickCoverImage` 그대로)
- 닉네임·피드백·로그아웃·탈퇴 화면 변경
- 홈 상단바 등 다른 곳의 `Avatar` 사용처 변경 (기존 호출부 그대로)

## 5. 용어 정의

`spec-fixed.md` §2와 같다. 추가:

| 용어             | 뜻                                                                                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **검색 전 영역** | 출발지 검색 화면에서 검색어가 비어 있을 때 결과 자리에 보이는 내용. 지금은 `서울·경기 내 출발지를 검색해주세요` 안내, 회원에게는 저장된 출발지 |
