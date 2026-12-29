상태: 진행

# REF-329 · 앱 화면 전체를 stackflow로 이전

> 이슈 #329. 브랜치 `refactor/#329/stackflow`. 범위 기준: `origin/develop` (`a431217`).
> 결정 근거: [INFRA-261219 스파이크 decision.md](../INFRA-261219-stackflow-spike/decision.md) (2026-12-20 A 승인).
> 스파이크 코드(참고용, 버릴 코드): 워크트리 `Desktop/moyeo-front-spike`, 브랜치 `spike/stackflow`.

## 목표 / 비목표

- **목표**: 로그인 후 앱 안 화면을 전부 stackflow activity로 옮겨, 뒤로 왔을 때 이전 화면 상태가 남고 iOS 스와이프 뒤로가 동작하게 한다. Next 라우트에는 밖에서 들어오는 입구만 남긴다.
- **비목표**: 화면 문구·디자인 변경, 쿠키 인증 전환, 그룹 기능 화면, 네이티브 앱 변경(웹 배포만으로 반영). 기존 기능의 동작은 바꾸지 않는다(이동 방식만 바뀐다).

## 동작 고정 방법

- 화면 본문 컴포넌트는 그대로 두고, **이동 호출만** 공용 이동 훅으로 바꾼다. 기존 RTL 테스트가 화면 동작을 고정한다
- 테스트의 `vi.mock('next/navigation')`(47개 파일)은 mock 대상만 새 이동 훅 모듈로 바꾼다. 검증하는 내용(어디로 이동하는지)은 바꾸지 않는다
- 이동 자체(전환·뒤로가기·상태 유지)는 테스트로 고정할 수 없어 묶음마다 실기기 체크리스트로 확인한다

## 영향 범위 (실측, 2026-12-20)

| 항목                                   | 수                                                                                                         |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `next/navigation`을 쓰는 비테스트 파일 | 약 70개 (`useRouter` 52, `useSearchParams` 12, `usePathname` 7, `redirect` 6, `notFound` 2, `useParams` 1) |
| 이동 호출                              | `router.replace` 54 · `push` 35 · `back` 13 · `refresh` 1                                                  |
| `next/link`                            | 6개 파일                                                                                                   |
| `next/navigation` mock 테스트          | 47개 파일                                                                                                  |
| 라우트 파일이 직접 이동을 다루는 곳    | `app/(protected)/meetings/**` 10개(위저드)                                                                 |

### 화면 분류

| 분류                                       | 라우트                                                                                                                                                                                                    | 처리                                                                                              |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **Next 유지 (입구)**                       | `/`(진입 분기), `/onboarding`, `/login`, `/auth/callback/[provider]`, `/nickname`(가입 단계), `/i/[inviteToken]/**`(서버 조회·OG·redirect), `/backend-api/[...path]`                                      | 그대로. 앱 화면으로 갈 때 이동 훅이 stackflow로 넘긴다                                            |
| **activity · 묶음 1 (홈·마이페이지)**      | `/home`, `/mypage`, `/mypage/departure/search`, `/mypage/departure/label`, `/mypage/withdraw`, `/legal/privacy`, `/legal/terms`                                                                           | 이전                                                                                              |
| **activity · 묶음 2 (약속 보기·수정)**     | `/meetings?code=`, `/meetings/confirmed?code=`, `/meetings/edit/{info,departure,departure/search,schedule}`, `/meetings/[meetingId]/invite`                                                               | 이전                                                                                              |
| **activity · 묶음 3 (약속 만들기 위저드)** | `/meetings/new` + 스텝 9개(`basic`·`cover`·`created`·`deadline`·`departure`·`departure/search`·`schedule/dates`·`schedule/times`·`time-range`), 인터셉트 모달 `departure/@modal/(.)search`, 위저드 layout | 이전. **activity 하나 + 단계는 stackflow step**. 인터셉트 모달은 출발지 검색 activity push로 대체 |

- `/legal/*`은 로그인 화면(Next)에서도 연다 → 입구에서 열면 그 activity 하나로 스택이 시작된다. 기능상 문제 없음
- 쿼리 파라미터(`?code=`)는 `plugin-history-sync`가 activity params로 그대로 매핑한다(스파이크에서 소스 확인)

## 설계

| 항목            | 결정                                                                                                                                                                                                                       |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 스택 위치       | `app/[...stack]/page.tsx` 하나(클라이언트 전용 `ssr: false`). **`(protected)` 밖**에 둔다 — 현황·확정·약관은 비로그인도 연다. 로그인이 필요한 activity는 activity 단위로 `ProtectedGuard`를 씌운다                         |
| 스택 정의       | `_app/stack/` — config(activity·route), `stackflow()`, 플러그인(basic-renderer·basic-ui cupertino·history-sync·스택 스냅샷), activity 등록                                                                                 |
| 이동 훅         | `shared/lib/navigation` — `useAppRouter()`(`push`·`replace`·`back`)와 `useAppSearchParams()`. 경로가 스택 activity면 stackflow, 아니면 Next. "바로 아래 화면으로 닫는 `replace`"는 `pop`. 테스트는 이 모듈 하나를 mock한다 |
| activity 래퍼   | 각 activity는 `AppScreen`으로 감싼다. 화면 본문은 `_pages`의 기존 컴포넌트 그대로                                                                                                                                          |
| 라이브러리 패치 | `@stackflow/react-ui-core` offset cleanup: 스와이프 복귀가 이미 `translate3d(0, 0, 0)`이면 `transform = ""`로 덮지 않는다 → `pnpm patch`로 고정, 업스트림 이슈                                                             |
| 뒤로가기        | `NativeBackProvider`는 그대로 동작(스파이크 확인: `passthrough` → WebView `goBack` → history-sync pop). `ROOT_PATHS`·`usePathname`은 묶음 4에서 스택 기준으로 정리                                                         |
| 데스크톱 폭     | `.app-shell`(최대 480px)이 positioned가 아니라 `AppScreen`이 화면 전체 폭으로 퍼질 수 있다 → 묶음 0에서 확인·조정                                                                                                          |

## 순서 체크리스트

**배포 단위**: 묶음마다 PR을 `develop`에 머지한다. 일부만 옮긴 상태에서도 경계를 넘으면 상태를 잃을 뿐 **지금보다 나빠지지 않는다**(스파이크 ④-추가 확인).

### 묶음 0 · 기반 (화면 이동 없음)

- [x] `[deps]` stackflow 패키지 5개 추가, `pnpm patch @stackflow/react-ui-core` (패치 1줄)
- [x] `[shared]` `shared/lib/navigation`: `useAppRouter` + `registerStackNavigator`. 스택이 등록되지 않으면 Next로 위임(동작 불변). `useAppSearchParams`는 쿼리를 읽는 activity가 처음 생기는 묶음 2로 미룸
- [x] `[_app]` `_app/stack/`: config·`stackflow()`·플러그인·`AppStack`(이동 훅에 stackflow 등록). activity 0개로 시작할 수 없으면 묶음 1과 합친다
- [x] `[app]` `app/[...stack]/page.tsx` + NotFound fallback activity(지금 `app/not-found.tsx`와 같은 화면)
- [x] `[_app]` `.app-shell` 안에서 `AppScreen`이 480px 폭을 지키는지 확인·조정 — `AppStack`을 `relative` 상자로 감쌈. 브라우저 눈 확인은 묶음 1에서 화면이 올라간 뒤
- [ ] `[검증]` `pnpm typecheck` ✅ · `pnpm lint` ✅(기존 `cta-section.stories.tsx` 경고 1건 제외) · `pnpm test` ✅(2026-12-25, 묶음 1과 함께) · `pnpm build` ✅
- 알게 된 것: 없는 URL은 history-sync가 fallback activity 경로(`/not-found`)로 주소를 바꾼다. 화면은 같다

### 묶음 1 · 홈·마이페이지

- [x] `[_pages]` 라우트 파일에 있던 화면 본문을 옮김: 마이페이지 → `_pages/mypage`, 탈퇴 → `_pages/withdraw`, 약관·방침 → `_pages/legal` (내용 변경 없음)
- [x] `[app]` 묶음 1 라우트 파일 삭제 → activity 7개 등록(`_app/stack/stack-activities.tsx`). 로그인 필요 화면은 activity마다 `ProtectedGuard`
- [x] 이동 호출 → `useAppRouter`: `BackButton`(shared, 모든 화면), 홈 상단바·확정 약속·약속 카드·약속 유형 Drawer·로그아웃·탈퇴·출발지 검색/이름. `next/link` → `AppLink`(shared/ui): 마이페이지 메뉴, 출발지 추가
- [x] 테스트 mock: `useAppRouter`가 Next `useRouter`를 감싸므로 기존 `next/navigation` mock이 그대로 통한다 → 47개 일괄 교체는 하지 않는다. `AppLink`를 새로 그리는 테스트 2개에만 mock 추가
- [x] 전환 중 포커스: shared `useStackScreen()`(`isInStack`·`isActive`·`hasEntered`). 출발지 검색은 스택 안에서 `hasEntered` 뒤 포커스, Next 화면은 지금처럼 `autoFocus`
- [x] 아래 화면 effect(리스크 1): 출발지 검색의 한도 가드를 `isActive`일 때만
- [x] `toStackAction` 확장: replace로 **아래 어느 화면이든** 가면 그 화면까지 `pop(count)`. 출발지 이름 화면의 `history.go(-2)`/`history.length` 분기를 `replace('/mypage')` 하나로
- [x] 전환 첫 프레임 회색 띠(2026-12-21): 아래 화면 offset은 즉시, 새 화면은 `useLazy`로 렌더 한 번 뒤 출발해 그 사이 빈 자리가 보였다. ui-core 패치에 "새 화면 paper의 `transitionrun`에 아래 화면도 출발(없으면 300ms 뒤)"을 추가. 녹화 프레임으로 확인
- [x] 출발지 저장 직후 흰 화면(2026-12-21): `reset()`이 `selected`를 비워 밀려나는 화면이 `null`을 그렸다. 비우기를 언마운트로 옮김 + 테스트 1건
- [x] 출발지 수정(#314)을 `SavedPlaceEdit`로 등록(2026-12-26). `placeId`를 읽으려고 묶음 2로 미뤘던 `useAppSearchParams`를 여기서 추가. 이름 입력칸은 수정 화면에서 자동 포커스하지 않는다(전환 중 포커스 방지)
- [x] 네이티브 뒤로가기(2026-12-26): 아래 화면의 핸들러가 대신 실행돼 출발지 수정에서 홈으로 가던 문제 → `useBackHandler`가 `isActive`일 때만 등록. 루트 판정은 주소 끝 `/`를 떼고 비교
- [ ] `[검증]` typecheck ✅ · lint ✅ · steiger ✅ · build ✅ · `pnpm test` ✅(2026-12-25) · 실기기

#### 묶음 1에서 남은 판단

- 주소로 바로 들어온 화면(아래가 비어 있음)의 뒤로가기는 replace라 **앞으로 가는 슬라이드**로 보인다. history-sync `defaultHistory`로 상위 화면을 깔아 두면 pop이 된다. 공개 화면(약관)엔 로그인 화면을 깔 수 없어 따로 다뤄야 한다 — 사용자 확인 중
  - 새로고침한 뒤에도 같다(2026-12-28 사용자 확인). 새로고침하면 스택에 그 화면 하나만 남는다. `defaultHistory`는 주소로 처음 들어올 때만 적용돼 새로고침에는 듣지 않는다. → 묶음 2에서 아래 화면이 없을 때의 `replace`는 전환 효과를 끄기로 함
- 화면 전환 방식(전부 push / 작업 단위는 아래에서 올라오는 모달)은 디자이너 확인 대상. 그 전까지 지금처럼 push
- `_app/stack/stack-screen.tsx`의 레이어 클래스(`will-change`·`backface-hidden`)는 회색 띠 원인이 아니었다. 스파이크의 스와이프 떨림 완화용이라 실기기 스와이프 확인 후 유지 여부 결정
- 첫 로드 때 콘솔 `Cannot update a component (Router) while rendering (Stack)`: history-sync가 첫 렌더 중 `replaceState`(주소 끝 `/` 정리)를 하고 Next 라우터가 그걸 받는다. 2026-12-28 소스로 확인: stackflow가 `store.init()`을 렌더 중에 부르고, Next가 감싼 `history.replaceState`가 Router 상태를 바꾼다. 개발 모드 경고이고 동작 문제는 확인 안 됨

#### 묶음 1 실기기 체크리스트

- [ ] 앱 첫 진입 → 홈. 새로고침해도 홈
- [ ] 홈 → 프로필 → 마이페이지: 밀려 들어오고, 스와이프 백 미리보기에 홈이 보인다
- [ ] 마이페이지 상단 뒤로 → 홈(pop). 그다음 Android 뒤로가기 → 앱 종료(홈이 루트)
- [x] 마이페이지 → 출발지 추가 → 검색: 들어오는 동안 화면이 밀리지 않고, 들어온 뒤 키보드가 뜬다
- [ ] 검색 → 이름 → 저장 → 마이페이지로 돌아온다. 뒤로가기가 검색·이름으로 가지 않는다
- [ ] 마이페이지 → 카드 ⋮ → 수정 → 저장 → 마이페이지로 돌아오고 카드가 바뀐다. 시트가 닫히는 중에 화면이 어색하게 겹치지 않고, 돌아온 뒤 스크롤이 잠기지 않는다
- [ ] 3개째 저장 직후 "최대" 토스트가 뜨지 않는다
- [ ] 마이페이지 → 개인정보처리방침/이용약관 → 뒤로 → 마이페이지
- [ ] 마이페이지 → 회원탈퇴 → 뒤로. (탈퇴 실행은 테스트 계정으로만)
- [x] 로그아웃 → 로그인 화면. 뒤로가기로 마이페이지에 돌아가지 않는다
- [x] 홈 → 약속 카드(Next 화면) → 뒤로 → 홈이 다시 그려진다(상태 초기화는 예상된 동작)
- [ ] 로그아웃 상태로 `/legal/privacy` 직접 열기 → 열린다(공개)
- [ ] 데스크톱 브라우저에서 화면 폭이 480px 안에 머문다

#### 묶음 1 실기기에서 나온 것 (2026-12-28)

- **iOS만 출발지 검색에서 키보드가 자동으로 안 뜬다.** Android는 뜬다. 화면 밀림은 없다. 포커스를 전환 뒤로 미뤄 탭 동작과 떨어진 것이 원인으로 보인다. iOS WebView는 기본값에서 사용자 동작 없는 포커스에 키보드를 열지 않는다. 네이티브 WebView에 `keyboardDisplayRequiresUserAction={false}`(iOS 전용)를 넣어 별도 PR로 처리한다(브랜치 `fix/#329/search-keyboard`). 아이폰에서 키보드가 뜨는 것 확인
- **토스트가 하단 safe area를 침범한다.** 네이티브는 Android에만 하단 inset을 주고, 웹은 하단 inset을 쓰지 않는다(토스트 `1rem`, CTA·드로어 `pb-11` 고정). stackflow와 무관해 별도 작업으로 검토
- **홈 캐러셀이 1번으로 돌아간다.** 현황이 아직 Next 화면이라 홈이 다시 마운트된다. 묶음 2에서 현황이 activity가 되면 홈이 유지된다 → 묶음 2 실기기에서 확인
- **Android 로그아웃 뒤 뒤로가기에 스플래시가 잠깐 보인다.** `replace('/login')`은 마이페이지 기록만 바꿔 그 아래 `/home`이 남고, `ProtectedGuard`가 다시 로그인으로 보낸다. 묶음 4 뒤로가기 정리에서 처리(제안)

### 묶음 2 · 약속 보기·수정

- [x] `[app]` 라우트 7개(현황·확정·정보 수정·일정 수정·출발지 수정·출발지 검색·초대 공유)를 지우고 activity로 등록. 초대 공유 본문은 `_pages/meeting-invite`로 옮김. 게스트도 쓰는 화면은 가드 없음, 초대 공유만 `isProtected`
- [x] 이동 호출 → `useAppRouter`, 쿼리 → `useAppSearchParams`
- [x] 현황 탭(`?tab=`)은 `replaceStep`. 화면이 유지돼 스크롤이 남는다. `STACK_ROUTES`의 `viewParams: ['tab']`가 다르기만 하면 같은 현황으로 보고 pop한다
- [x] 정보 수정의 현황 리다이렉트는 `isActive`일 때만
- [x] 아래 화면은 다시 마운트되지 않아 오래된 조회를 다시 읽을 기회가 없다 → 화면으로 돌아올 때 오래된 조회만 다시 읽는다(`useRefetchOnReturn`)
- [x] 아래 화면이 없을 때의 `replace`는 전환 효과를 끈다(`isAnimated`). 새로고침 뒤 뒤로 버튼이 앞으로 가는 것처럼 보이던 문제
- [x] 실기기에서 나온 것(2026-12-28): 응답 수정 저장 토스트가 전환이 끝날 때 내려앉음 → `ToastOffsetBoundary`는 맨 위 화면일 때만 높이를 전하고, 저장 안내는 수정 화면이 물러날 때 띄운다(`useToastOnLeave`). 정보 수정에서 스와이프 뒤로가 확인 팝업을 건너뜀 → 바꾼 것이 있으면 스와이프를 막는다(`usePreventSwipeBack`)
- [x] 응답 수정(일정·출발지)도 바꾼 것이 있으면 나가기 전에 확인받는다(2026-12-28 사용자 요청, 새 동작). 정보 수정의 `DiscardChangesDialog`를 `EditResponseLayout`에 넣고 스와이프를 막는다. 출발지 초안은 화면이 사라질 때 비운다
- [x] 실기기에서 나온 것 2(2026-12-28): 약속을 만든 뒤 공유 화면 대신 홈이 나옴. 스택을 모듈에서 한 번만 만들어, Next 화면에 나갔다 다른 주소로 돌아와도 history-sync가 처음 읽은 주소와 기록을 썼다 → 들어올 때마다 만들고 나갈 때 리스너를 뗀다(`createAppStack`, `createDisposableHistory`)
- [x] 확정 화면 → 현황은 `replace`. 뒤로 갔을 때 확정 화면이 다시 나오지 않는다(2026-12-28 사용자 의견)
- [x] 브라우저 확인(API는 가짜 응답): 홈 → 현황 → 탭 → 출발지 수정 → 검색 → 뒤로 → 홈에서 상태 유지, 삭제 뒤 홈, 직접 진입 5개, 새로고침
- [ ] `[검증]` typecheck ✅ · lint ✅ · steiger ✅ · `pnpm test` ✅ · build(CI) · 실기기

#### 묶음 2에서 남은 것

- ~~Next 화면 → 현황 → 뒤로 가면 콘솔에 `popstate` 오류~~ → 스택을 버릴 때 리스너를 떼면서 해결(브라우저 확인)

#### 묶음 2 실기기 체크리스트

- [x] 홈 캐러셀 3번 카드 → 현황 → 뒤로 → 홈 캐러셀이 3번 그대로다
- [ ] 현황에서 스크롤을 내리고 탭을 바꿔도 맨 위로 튀지 않는다
- [ ] 위치 탭 → 내 응답 수정 → 저장 → 위치 탭으로 돌아오고 값이 바뀌어 있다
- [ ] 출발지 수정 → 검색 → 고르기 → 수정 화면에 고른 곳이 보인다
- [ ] 일정 수정: 시간표 드래그와 가장자리 자동 스크롤이 된다. 드래그가 스와이프 뒤로와 겹치지 않는다(겹치지 않는 것은 확인)
- [ ] 정보 수정에서 값을 바꾸고 뒤로 → 확인 팝업. 바꾼 것이 있으면 아이폰 스와이프 뒤로가 안 되고, 없으면 된다
- [ ] 응답 수정(일정·출발지)에서 바꾸고 뒤로 → 확인 팝업, 스와이프는 안 된다. 바꾼 것이 없으면 바로 닫힌다
- [ ] 일정·위치 확정 → 확정 화면 → 약속 보기 / 홈으로
- [ ] 약속 삭제·나가기 → 홈. 목록에서 사라지고 화면이 눌린다
- [ ] 초대 링크(Next) → 현황 → 뒤로. 게스트로도 확인
- [ ] 약속 만들기 완료 → 초대 공유 → 홈으로

### 묶음 3 · 약속 만들기 위저드

- [x] 위저드 = **activity 하나**(`MeetingCreate`). 상단바·`WizardProgress`는 고정, 단계 내용만 바뀐다. 본문은 `_pages/meeting-create`. 같은 흐름의 끝인 초대 공유(`meeting-invite`)도 이 슬라이스로 합침(steiger 슬라이스 수 20개 제한)
- [x] 단계 이동은 stackflow step. 주소는 그대로다(`/meetings/new(/:step(/:substep))`). `push` → `pushStep`, 지나온 단계로 `replace` → `popStep`, 기록이 없으면 `replaceStep`. 같은 단계로 두 번 오면 무시한다(연달아 누르기)
- [x] `useStepGuard`는 위저드가 맨 위일 때만 보낸다. 진입점 `/meetings/new`도 이 가드가 처리한다
- [x] 위저드 안에서는 iOS 스와이프 뒤로를 막는다(`usePreventSwipeBack`)
- [x] 단계 사이 내용 전환 효과는 넣지 않았다(지금과 같음). 효과는 디자이너 확인 후 별도로
  - 후속(2026-12-28 사용자 승인, 별도 PR): 상단바·진행 바·하단 버튼은 두고 내용만 짧게 민다(다음은 오른쪽에서, 이전은 왼쪽에서). 왼쪽 끝 스와이프는 이전 단계와 지금 단계가 하단 버튼까지 나란히 손가락을 따라 움직인다(버튼이 단계마다 달라서). 충분히 밀고 놓으면 한 단계만 되돌린다. 첫 단계에서는 움직이지 않는다(`useStepTransition`). 다음으로 가는 스와이프는 넣지 않는다(입력 확정·생성을 실수로 하게 되고 시간표 드래그와 겹친다). 동작하는 화면으로 디자이너 확인
  - ssgoi는 넣지 않는다. 뒤로 스와이프 기능이 없고(감지만 한다) 화면 전환 역할이 stackflow와 겹친다
- [x] 인터셉트 모달(`@modal/(.)search`) 제거 → 출발지 검색 activity. 쓰는 곳이 없어진 `FullScreenModal` 삭제
- [x] draft `reset()` 시점: 만든 뒤에는 초대 화면이 열릴 때(그대로), 홈으로 나갈 때는 위저드가 사라질 때. 바로 비우면 밀려나는 화면이 빈 칸으로 보인다
- [x] 브라우저 확인(API는 가짜 응답): 위치 정하기 처음부터 공유까지, 단계 뒤로·다시 다음, 스와이프 막힘, 새로고침 뒤 단계 되돌리기, 초안 없이 직접 진입
- [ ] `[검증]` typecheck ✅ · lint ✅ · steiger ✅ · `pnpm test` ✅ · build(PR CI) · 실기기(아래)

#### 묶음 3 실기기 체크리스트

- [ ] 홈 + 버튼 → 유형 선택 → 위저드. 드로어가 닫히며 화면이 매끄럽게 넘어간다
- [x] 일정 & 위치 정하기로 처음부터 공유까지 (2026-12-28 사용자 확인, 아래 [x]도 같음)
- [ ] 진행 바가 단계마다 차오른다
- [x] `<`와 Android 뒤로가기가 한 단계씩 되돌아가고, 입력이 남는다. 첫 단계에서는 홈으로 나간다
- [x] 아이폰 스와이프로 위저드가 닫히지 않는다. 출발지 검색에서는 스와이프로 닫힌다
- [x] 출발지 검색: 키보드가 뜨고, 고르면 출발지 단계로 돌아온다
- [x] 약속을 만든 뒤 공유 화면 → 뒤로 → 홈. 위저드로 돌아가지 않는다

### 묶음 4 · 정리

- [x] `NativeBackProvider`: 누른 순간 스택의 맨 위 화면으로 판단(`isStackAtRoot`). 스택은 닫히는 전환이 끝난 뒤 주소를 바꿔, 그 사이 뒤로가기를 누르면 홈인데도 앱이 종료되지 않았다. 스택이 없을 때만 주소(`/`, `/home`)로 판단
- [x] 앱 화면에서 `next/navigation` 직접 사용이 남지 않았는지 검색 — 남은 것은 입구 화면(초대·온보딩·로그인·콜백·닉네임), 가드, dev-auth, 이동 훅 자체뿐. 찾을 수 없음 화면의 `next/link`는 Next 입구 화면(`/`)으로 가므로 그대로 둔다
- [x] 규칙: `.claude/rules/`에 stack navigation 규칙(이동 훅만 쓴다, 전환 중 무거운 작업 금지, 아래 화면 effect 주의) + `fsd-pages.md` activity 배치
- [x] `CLAUDE.md`: Follow-ups의 stackflow 줄 → Tech Stack·FSD 본문으로
- [ ] 업스트림에 패치 이슈 등록 (사용자 확인 후)
  - 패치 ②(회색 띠): 최소 예제에서 원본 1.3.8로 매번 재현됨(빈틈 chromium 10.7px, webkit 17.7~31px, 패치 후 0px). 신고 대상
  - 패치 ①(스와이프 버벅임): 최소 예제에서 재현되지 않음. `transform=""`로 덮어도 스타일시트 기본값이 같아 전환이 다시 시작되지 않는다. `decision.md`의 "원인 1 확정"은 틀렸을 수 있다. 실기기에서 다시 재기 전에는 신고하지 않고 패치는 유지
- [x] `[검증]` typecheck(`src`) ✅ · lint ✅ · steiger ✅ · 브라우저 ✅ · `pnpm test` ✅ · 갤럭시 뒤로가기 ✅(2026-12-29)

## 리스크

| #   | 리스크                                                                                                                                                                                                                                     | 영향                                                           | 대응                                                                                                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 1   | **아래 화면이 계속 마운트돼 있다.** 지금은 화면을 떠나면 언마운트돼 effect·가드가 멈추지만, 스택에서는 살아 있다. 예: 마이페이지 아래 깔린 홈의 effect, 현황 아래 깔린 화면의 리다이렉트. (위저드는 activity 하나라 단계 가드는 해당 없음) | 엉뚱한 화면 이동, 중복 요청                                    | 가드·리다이렉트 effect는 `useActivity().isActive`일 때만 동작. 묶음마다 "아래 화면에서 도는 effect" 목록을 만든다 |
| 2   | 전환 중 포커스·무거운 작업                                                                                                                                                                                                                 | 화면이 밀리고 아래 화면이 비침(스파이크 확인)                  | `enter-done` 뒤에. 묶음마다 `autoFocus` 검색                                                                      |
| 3   | 오버레이(드로어·다이얼로그) 뒤로가기 핸들러가 아래 화면에서도 등록된 채 남음                                                                                                                                                               | 뒤로가기가 보이지 않는 오버레이를 닫음                         | 열린 오버레이만 등록되므로 대부분 문제없음. 실기기 ⑦ 항목으로 확인                                                |
| 4   | 테스트 mock 교체 47개                                                                                                                                                                                                                      | 교체 중 누락 → 테스트가 실제 Next 라우터를 호출                | 묶음마다 해당 테스트만. `next/navigation` mock 잔존 검색                                                          |
| 5   | 데스크톱 브라우저 폭                                                                                                                                                                                                                       | 앱 화면이 480px을 넘어 퍼짐                                    | 묶음 0에서 확인                                                                                                   |
| 6   | 라이브러리 패치 유지                                                                                                                                                                                                                       | stackflow 업데이트 시 패치 충돌                                | `pnpm patch` 파일로 고정, 업스트림 이슈                                                                           |
| 7   | 구버전 앱(1.0.1·1.0.2)                                                                                                                                                                                                                     | 웹만 바뀌므로 영향 적음. 뒤로가기는 기존 `BACK_PRESSED` 그대로 | 묶음 1 실기기에서 TestFlight·스토어 앱으로도 확인                                                                 |

## 검증

- 자동 (묶음마다): `pnpm typecheck` · `pnpm lint`(steiger) · (사용자) `pnpm test` · `pnpm build`
- 실기기 (묶음마다, 아이폰·갤럭시): 그 묶음 화면으로
  1. 들어가기·나오기 전환이 부드러운지, 2. 뒤로 왔을 때 스크롤·입력이 남는지, 3. 스와이프 뒤로(아이폰),
  2. 하드웨어 뒤로가기 순서(갤럭시: 오버레이 → 화면 → 홈에서 종료), 5. 드로어 열고 뒤로가기,
  3. 묶음 경계(Next 입구 ↔ activity) 오가기, 7. URL 직접 진입·새로고침
- 실기기 준비: dev client + Git Bash `REACT_NATIVE_PACKAGER_HOSTNAME=<PC IP> pnpm dev:native`

## 확인 필요

1. 디자이너: 위저드 단계 사이 내용 전환 효과(없음 / 페이드 / 짧은 슬라이드). 시안 프로토타입에 전환이 있는지

### 결정 (2026-12-20 사용자 승인)

- 입구 화면(`/`·온보딩·로그인·로그인 콜백·닉네임)은 Next에 둔다
- 묶음마다 PR을 `develop`에 머지한다
- 위저드는 activity 하나 + stackflow step. 진행 바가 고정된 지금 구조(B)와 맞고, 단계마다 화면이 통째로 밀리면 진행 바가 같이 밀려 "차오르는" 느낌이 깨진다
