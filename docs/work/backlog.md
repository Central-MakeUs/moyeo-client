# 백로그 — 작업 중 발견한 범위 밖 문제

작업하다 발견했지만 그 자리에서 고치지 않은 것들. 규칙은 `.claude/rules/work-record.md` §3.
처리했거나 GitHub 이슈로 옮겼으면 체크하고 이슈 번호를 붙인다.

형식: `- [ ] YYYY-MM-DD · 무엇이 문제인가 (근거) · 발견: 작업 ID`

---

## 하네스 기준과 다른 기존 코드 (2026-11-25, 발견: INFRA-harness-rules)

기준은 `.claude/rules/`다. 아래는 **기준이 맞고 코드가 틀린** 항목이다.
대부분 구조 이전이라 `REF` 작업으로 묶어 처리한다.

### 구조 (REF)

- [x] `shared/model/` 브릿지 파일 → `shared/bridge/` (REF-299-bridge) (`fsd-shared.md` §1) — 브릿지 손보기(5번)와 같이 하면 좋다
- [ ] `shared/model/` 훅 `back-handler`·`submission-lock` → `shared/lib/` 이동 완료(REF-299-bridge). `submission-lock` store의 `_app` 프로바이더 이전은 남음 (`fsd-shared.md` §1, `state-convention.md` §2)
- [ ] `shared/assets/icons` → `shared/ui/icon/` 안, `images`·`illustrations` → 쓰는 곳 옆 (`fsd-shared.md` §1). `scripts/generate-icons.mjs` 입력 경로도 함께
- [ ] `shared/lib/render-with-query.tsx` → `shared/lib/testing/` (`fsd-shared.md` §1)
- [ ] entity Query 훅 `entities/*/model/use-*-query.ts` → `entities/*/api/` (`fsd-entities.md` §2, `api-convention.md` §4)
- [ ] feature mutation 훅 `features/meeting/*/model/use-*.ts` → `api/` (`fsd-features.md` §2)
- [ ] **(확정)** `features/meeting/*` slice group → 평평한 `features/meeting-*` 10개, import 69곳/52파일. 매핑은 `fsd-features.md` §1. 이전 후 훅의 group 인식 제거. `dev-auth`·`onboarding`·`social-login` 이름도 같은 작업에서 판단
- [ ] draft store 이름 `create-meeting-draft.ts`/`useCreateMeetingDraft` 등 → `{slice}-store.ts`/`use{Slice}Store` (`state-convention.md` §2)
- [ ] 일부 라우트(`app/(protected)/meetings/[meetingId]/invite/page.tsx` 등)가 화면 조립을 라우트 파일에서 함 → `_pages`로 위임 (`fsd-pages.md` §1)
- [ ] 2026-12-18 · `apps/native/app/index.tsx`가 브릿지 분리 후에도 약 740줄 — 오프라인 감지·WebView 복구(167~410줄), Android 뒤로가기·종료 확인(431~536줄), 외부 링크 처리를 훅으로 분리하면 읽기 쉬워진다. 동작 불변 REF, 네이티브는 테스트가 없어 실기기 체크리스트로 전후 대조 · 발견: REF-299-bridge

### 동작·경계 (FIX / REF)

- [ ] `create-meeting` 스텝 컴포넌트 7곳 `useCreateMeetingDraft()` 전체 구독 → selector (`state-convention.md` §3)
- [ ] entity `MeetingCard`가 직접 `router.push` → 위젯이 `MeetingCardView` + `onClick` (`fsd-entities.md` §3)
- [ ] widget `ConfirmedMeetingSection`이 직접 `router.push` → `onSelect`로 올리고 `_pages/home`이 이동 (`fsd-widgets.md` §4·§6)
- [ ] `Button`이 `asChild`면 로딩을 조용히 끔 → props 배타 유니온으로 컴파일 시점 차단 (`component-convention.md` §11)

### 설정 (INFRA)

- [ ] `verbatimModuleSyntax: true` 켜기 + 기존 type import 정리 (`import-convention.md` §4)
- [ ] `src/test-setup.ts`에 `vi.restoreAllMocks()` 추가 — 기존 테스트가 서로의 mock에 기대는지 확인 (`test-policy.md` §3)
- [ ] `shared/config/` 만들고 흩어진 `process.env.NEXT_PUBLIC_*` 읽기를 모으기 (`fsd-shared.md` §4, `constants-convention.md`)
- [ ] `Thumbnail` 원격 이미지 `unoptimized` → `images.remotePatterns` 등록 후 최적화 (`image-convention.md` §1)
- [ ] 이슈 #234(`next.config.js` `process` no-undef)는 현재 `pnpm lint`에서 재현되지 않는다 — 이미 해소됐다면 이슈 닫기
- [ ] `radix-ui`와 `@base-ui/react`(toast만 사용) 중복 정리 여부 결정 (`component-convention.md` §3)
- [ ] 2026-11-25 · `eslint-plugin-react-hooks` 7의 React Compiler 규칙 14개를 켜면 web에서 29건(11개 파일: `set-state-in-effect`·`refs`·`immutability` 등)이 나온다. 주요 위치: `shared/ui/calendar/use-drag-select.ts`, `shared/ui/time-grid/use-axis-locked-touch-scroll.ts`, `shared/ui/carousel/carousel.tsx`, `features/meeting/create-meeting/model/use-submit-meeting.ts`, `entities/guest-session/model/use-guest-session.ts`. 정리 후 `packages/eslint-config`의 규칙 2개 나열을 `configs.recommended.rules`로 되돌린다 · 발견: INFRA-295
- [ ] 2026-11-25 · steiger 0.10 `fsd/segments-by-purpose`가 `shared/assets`, `_pages/onboarding/assets`를 잡는다 — 둘 다 쓰는 곳 옆으로 옮기고 `apps/web/steiger.config.js`의 임시 off 블록 삭제 (`fsd-shared.md` §1) · 발견: INFRA-295
- [ ] 2026-11-25 · **orval 8.49는 쓸 수 없다**: 같은 명세로 재생성하면 `generated/meeting/meeting.faker.ts`·`meeting.msw.ts`·`schemas/index.faker.ts`에서 TS 에러 26건(nullable 필드의 faker 값이 `| null`로 나와 스키마 타입과 충돌). 8.22.0은 0건. 8.22.0 고정 유지하고, 이후 버전에서 고쳐졌는지 주기적으로 확인 · 발견: INFRA-295
- [ ] 2026-11-25 · **백엔드 명세가 `generated/`보다 앞서 있다**: 서버에 `refresh`·`logout` 엔드포인트와 `AuthResponse.refreshToken`이 추가됐고 일부 설명이 바뀌었다(8.22.0 재생성 시 16파일, +320/-18, 타입 에러 0건). 의존성 PR에 섞지 않고 별도로 재생성한다. 자동 로그인(갱신 토큰) 작업과 함께 처리 · 발견: INFRA-295
- [ ] 2026-12-11 · 재시도 버튼이 `Button variant="outline"`에 `className`으로 글자색·간격을 덮어쓴다(`text-semibold-14 text-neutral-500 gap-0.5 px-7`). `app/error.tsx`와 `widgets/mypage/ui/saved-place-section.tsx` 두 곳. 시안 `89:3940`의 재시도 버튼을 `buttonVariants`에 정식 variant로 올리고 두 곳을 바꾼다 (`className-convention.md` §6) · 발견: #305
- [ ] 2026-12-25 · `features/saved-place`의 `add-saved-place`·`delete-saved-place`를 `add`·`delete`로 줄여 `edit`과 형식을 맞춘다. #329가 같은 파일을 고치고 있어 머지 후에 한다 · 발견: #314
- [ ] 2026-12-29 · 개발 모드에서 스택 화면을 열면 `Cannot update a component (Router) while rendering (Stack)` 경고. `/legal/privacy`·`/mypage`에서 확인, 원인 미조사 · 발견: NAT-261229
- [ ] 2026-12-29 · `next.config.js`의 `allowedDevOrigins` 패턴(`192.168.*` 등)이 네 칸 IP와 맞지 않아 실기기 개발 접속이 막힘. `192.168.*.*`처럼 고쳐야 함. 지금은 `ALLOWED_DEV_ORIGINS`로 우회 · 발견: NAT-261229
