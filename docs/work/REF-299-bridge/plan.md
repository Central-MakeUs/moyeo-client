상태: 진행 — 단계 1 완료(PR #302 머지), 단계 2 PR A(#327)·PR B 구현, 폰 확인 남음 (2026-12-18)

# REF-299 · 네이티브↔웹 브릿지 정리

> 이슈 #299. 범위 기준: `origin/develop` (`413eab3`).
> 전체 로드맵: **① 브릿지(이 문서)** → ② stackflow 스파이크 → ③ top-app-bar · pull-to-refresh → ④ 피그마 플로우(다음 주 마감)

## 목표 / 비목표

- **목표**: 새 브릿지 기능(사진 크롭·새로고침·앱 정보 등)을 타입 하나 + 핸들러 하나로 추가할 수 있는 구조로 정리하고, 웹이 앱 버전을 알 수 있게 한다.
- **비목표**: 기존 메시지의 이름·형식 변경. 구버전 앱(1.0.0 / 1.0.1 / 배포 예정 1.0.2)이 오래 공존하므로 **기존 메시지는 그대로 둔다.** 기존 기능의 신규 프로토콜 이전과 legacy 제거는 구버전이 사라진 뒤 별도 작업으로 한다.

## 기준 예시 판정 — gravit-harness-base 채택

| 항목           | 20기 실습 템플릿              | gravit-harness-base                                 | 모여 현재                                                 |
| -------------- | ----------------------------- | --------------------------------------------------- | --------------------------------------------------------- |
| 봉투           | `{type, payload, requestId?}` | `kind: request/response/event` + `id` + `ok`        | 요청마다 `*_RESULT` 타입을 따로 정의, requestId 수동 반사 |
| 앱→웹 이벤트   | 없음                          | `kind: 'event'` (`APP_FOREGROUND`)                  | `APP_STATE`·`BACK_PRESSED`가 응답과 같은 유니온에 섞임    |
| 모르는 요청    | `INVALID_REQUEST` 응답        | `UNSUPPORTED` 응답                                  | 침묵 → 웹은 타임아웃까지 대기                             |
| origin 검사    | `isAllowedUrl`                | `isAllowedBridgeOrigin` (요청만)                    | **없음** (아래 리스크 1)                                  |
| 앱 감지 / 버전 | 없음                          | UA 마커 `GravitNative/{버전}` + `APP_INFO`          | `window.ReactNativeWebView` 존재만                        |
| 네이티브 구조  | `useBridge` + `handlers` 객체 | `createBridge({handlers, allowedUrl, onUnhandled})` | 957줄 `index.tsx` 안의 `switch`                           |
| legacy 공존    | —                             | `onUnhandled`로 봉투가 아닌 메시지를 기존 경로로    | —                                                         |
| 테스트         | 없음                          | protocol·web 양쪽 단위 테스트                       | web만 일부                                                |

템플릿은 같은 아이디어를 교육용으로 단순화한 것이다. **legacy 공존 장치(`onUnhandled`)·이벤트 채널·origin 검사·UA 버전 마커**가 모여의 제약(구버전 공존)에 그대로 맞아서 gravit을 기준으로 한다.

## 착수 판단

| 질문                  | 답 (근거)                                                                                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 동작을 무엇으로 고정? | web: 기존 `request-native.test.ts` · `use-bridge.test.ts` · `native-context.test.ts` (사용자 실행). native: 테스트 없음 → 아래 실기기 체크리스트로 전후 대조 |
| 되돌릴 수 있나        | 단계 1(이동·추출)과 단계 2(신규 프로토콜)를 커밋 분리. 웹은 Vercel 롤백, 네이티브는 스토어 배포 전까지 영향 없음                                             |
| 다른 작업과 겹침      | `fix/native-www-domain` — 파일 안 겹침. **`feat/#260/native-current-location`과 크게 겹침** (확인 필요 3)                                                    |
| 웹·네이티브 양쪽?     | 예. 하위 호환 순서: ① 네이티브가 legacy + 봉투 둘 다 받음 → ② 웹은 UA 마커가 있을 때만 봉투 사용, 없으면 legacy → ③ legacy 제거는 구버전 소멸 후 별도 작업   |

## 영향 분석 (실측)

**web** — `shared/model/`의 브릿지 파일은 `fsd-shared.md`가 이미 `shared/api/bridge/`로 지정해 둔 상태다.

| 현재 위치                                                                        | 목표 위치            | 변경 종류 | import 영향 |
| -------------------------------------------------------------------------------- | -------------------- | --------- | ----------- |
| `shared/model/{use-bridge,request-native,native-context,native-capabilities}.ts` | `shared/api/bridge/` | 이동      | 아래 11파일 |
| `shared/model/{request-pick-image,request-social-login}.ts`                      | `shared/api/bridge/` | 이동      | 〃          |
| `shared/model/{back-handler,submission-lock}.ts`                                 | `shared/lib/`        | 이동      | 〃          |

사용처 11파일: `app/(public)/page.tsx`, `_app/analytics/clarity-initializer.tsx`, `_app/providers/native-back-provider.tsx`, `entities/session/{model/session-contract.ts, ui/session-provider.tsx}`, `features/meeting/create-meeting/{model/use-cover-image-picker.ts, ui/schedule-times-step.tsx}`, `features/meeting/invite-join-entry/model/use-join-entry.ts`, `features/meeting/invite-share/model/use-invite-share.ts`, `features/social-login/{model/use-social-login.ts, ui/social-login-buttons.tsx}`

**native**

| 구분 | 파일                                                                                                                                           |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 신규 | `apps/native/bridge/create-bridge.ts`, `bridge/legacy-handler.ts`(기존 switch 이전), `bridge/handlers/{app-info,…}.ts`                         |
| 수정 | `apps/native/app/index.tsx` — `handleMessage` switch·`pickCoverImage` 등을 `bridge/`로 추출. WebView 생명주기·오프라인·뒤로가기는 이번 범위 밖 |

**protocol** — `packages/types/src/bridge.ts`(160줄, legacy 계약)는 그대로 두고, 봉투 계약·파서를 `packages/types/src/bridge-protocol/`에 추가한다. (gravit은 별도 패키지지만, `@repo/types`가 이미 양쪽에 연결돼 있어 새 패키지 설정 비용을 아낀다 — 확인 필요 2)

## 순서

**단계 1 — 구조만 (동작 불변, `refactor`)**

- [x] `[shared]` 브릿지 파일 → **`shared/bridge/`**, 훅 → `shared/lib/` 이동 + 29파일 import 갱신 (내용 수정 없음). 테스트 3파일은 `vi.mock` 경로만 바뀜
  - 계획의 `shared/api/bridge/`에서 바꿨다: steiger가 `@/shared/api/bridge` 직접 참조를 막아 `@/shared/api` 배럴을 거쳐야 하는데, 그 배럴을 통째로 mock 하는 테스트가 8개라 브릿지가 섞이면 mock 범위가 바뀐다. `fsd-shared.md`를 갱신했다
- [x] `[native]` 메시지 switch → `bridge/legacy-message-handler.ts`, `pickCoverImage` → `bridge/pick-cover-image.ts`. 원본과 공백 제외 diff 동일 확인. `BACK_RESULT`만 `onBackResult` 콜백으로 대조 로직을 `index.tsx`에 남겼다
- [ ] `[검증]` `pnpm typecheck` ✅ · `pnpm lint`(steiger 포함) ✅ · (사용자) `pnpm test` · 실기기 체크리스트 전체

**단계 2 — 봉투 프로토콜 추가 (legacy 공존, `feat`)**

브랜치 `feat/#299/bridge-envelope` (PR #302 위에 쌓음. #302가 Squash 머지되면 `git rebase --onto origin/develop refactor/#299/bridge`로 옮긴다).
기준 코드: `gravit-harness-base`의 `packages/bridge-protocol`, `apps/native/bridge/create-bridge.ts`, `apps/web/src/shared/api/bridge/` (2026-12-18 읽음).

**결정 (2026-12-18 사용자)**

| #   | 질문                                    | 결정                                                                                                     |
| --- | --------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| D1  | 뒤로가기(`BACK_PRESSED`→`BACK_RESULT`)  | **레거시로 유지.** 앱이 묻고 웹이 답하는 방향이라 gravit 봉투에 자리가 없다. stackflow 결정 때 다시 본다 |
| D2  | 봉투로 처음 만들 기능                   | **`APP_INFO` + UA 마커만.** 기존 기능(로그인·사진·복사·공유)은 레거시 그대로, 새 기능부터 봉투           |
| D3  | 레거시 `READY`→`AUTH_TOKEN` origin 검사 | **PR A에 넣는다** (리스크 1)                                                                             |

**gravit과 다르게 가져갈 것**

- 위치: 계약·파서는 `packages/types/src/bridge-protocol/` (별도 패키지 아님, 확인 필요 2 결정). 웹은 `shared/bridge/` (단계 1에서 정한 위치)
- 웹 채널은 **봉투가 아닌 메시지를 경고 없이 무시한다.** gravit은 경고를 찍지만 모여는 `AUTH_TOKEN`·`BACK_PRESSED` 같은 레거시가 계속 온다
- origin 검사는 봉투 요청만이 아니라 **레거시 메시지에도** 적용한다 (D3). `createBridge`가 메시지를 받자마자 검사하고, 통과한 것만 봉투/레거시로 나눈다
- 웹의 봉투 요청 함수 이름은 `requestBridge`로 한다. 기존 레거시 `requestNative(message, responseType)`는 이름을 그대로 둔다 — 바꾸면 호출부·mock이 다시 흔들린다

**PR A — 앱이 봉투를 받을 수 있게 + origin 검사**

- [x] `[protocol]` `packages/types/src/bridge-protocol/`: `contracts.ts`(`APP_INFO`만. 이벤트 타입은 쓰는 곳이 없어 첫 이벤트 때 추가) · `envelope.ts`(`parseBridgeMessage`) · `error-codes.ts` · `bridge-origin.ts`(`isAllowedBridgeOrigin`) · `user-agent.ts`(`MoyeoNative`) + 단위 테스트
  - `@repo/types`에 `vitest run` 스크립트와 `vitest` devDependency 추가 (확인 필요 4)
- [x] `[native]` `bridge/create-bridge.ts` + `bridge/bridge-handler-error.ts` + `bridge/handlers/app-info.ts`
- [x] `[native]` `index.tsx`: `createBridge({ handlers, allowedUrl: WEB_URL, postMessage, onLegacyMessage })`를 `onMessage`에 연결. origin이 다르면 레거시도 처리하지 않는다
- [x] `[native]` `<WebView applicationNameForUserAgent={`MoyeoNative/${appVersion}`}>` — 기본 UA를 대체하지 않고 뒤에 붙인다(대체하면 일부 소셜 로그인이 막힌다)
- [x] `[검증]` native `tsc`·eslint·prettier, web 타입체크, `expo export --platform android` 번들 통과 (2026-12-18)
- [ ] `[검증]` (사용자) `pnpm --filter @repo/types test`
- [ ] `[검증]` 폰 체크리스트 ①~⑦ 그대로 + 개발 웹(LAN `http://IP:3000`)에서도 로그인 유지(origin 비교가 개발 주소에서도 맞는지)

**PR B — 웹이 봉투를 쓸 수 있게** (PR A 위에 쌓음)

- [x] `[shared]` `shared/bridge/`: `native-message-channel.ts`(봉투 응답만 골라 분배, 나머지는 경고 없이 무시) · `request-bridge.ts`(id 대조·타임아웃·`BridgeError`) · `native-environment.ts`(`isNativeApp` = UA 마커) + 단위 테스트
  - `native-events.ts`(`subscribeNativeEvent`)는 뺐다. 이벤트 계약이 아직 없다(PR A와 같은 이유). 첫 이벤트 때 채널에서 나눈다
- [x] `[shared]` 배럴(`shared/bridge/index.ts`)에 추가. 기존 레거시 export는 그대로
- [ ] `[검증]` 새 웹 + **현재 스토어 앱(마커 없음)**: 레거시만 쓰고 ①~⑦ 동일 / 새 웹 + PR A 앱: `requestBridge('APP_INFO')`가 버전을 돌려줌
- [x] `[검증]` web eslint·check-types·steiger·`next build` 통과 (2026-12-18). (사용자) `pnpm --filter @repo/web test`
- 이 단계에서 웹에 `APP_INFO`를 쓰는 화면은 없다. 단계 3의 업데이트 안내가 첫 사용처다

**단계 3 — 이후 (이 문서 범위 밖)**: 새 기능(크롭용 사진 선택, pull-to-refresh)은 봉투로만 추가. legacy 이전·제거는 구버전 비율 확인 후 별도 작업.

legacy를 지우려면 구버전 사용자를 새 버전으로 옮겨야 한다. 방향만 적어 둔다 (⚠️ PM과 논의 전, 2026-12-18):

1. 단계 2의 UA 마커(`MoyeoNative/{버전}`)로 앱 버전을 안다. 마커가 없으면 1.0.2 이하로 본다
2. 마커가 있는 버전이 스토어에 배포된 뒤, 버전별 사용 비율을 확인한다 (분석 도구 또는 서버 로그)
3. **최소 지원 버전**을 정하고, 그보다 낮으면 업데이트 안내 화면을 **웹에서** 띄운다. 구버전 앱도 웹을 띄우므로 앱 빌드 없이 적용된다
   - 강제(닫을 수 없음)와 권장(닫을 수 있음) 중 무엇을 쓸지, 문구는 기획이 정한다
   - 스토어 이동은 `itms-apps://`(iOS)·`market://`(Android) 스킴을 쓴다. 앱이 http(s)가 아닌 스킴을 `Linking.openURL`로 넘기기 때문이다(`handleShouldStartLoad`). `https://apps.apple.com`은 WebView 안에서 열릴 가능성이 높다. 1.0.0·1.0.1에도 이 처리가 있었는지 확인 필요
4. 최소 지원 버전을 올린 뒤 legacy 경로를 지운다

OTA로는 대신할 수 없다. `runtimeVersion` 정책이 `appVersion`이라 OTA는 같은 앱 버전에만 전달된다.

## 리스크

| #   | 리스크                                                                                                                                                        | 영향                  | 대응                                                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **현재 origin 검사가 없다.** `originWhitelist={['*']}`라 WebView가 외부 페이지(카카오 로그인 등)에 있을 때 그 페이지가 `READY`를 보내면 `AUTH_TOKEN`을 받는다 | 토큰 노출 가능 (보안) | 단계 2에서 legacy 포함 전 요청에 origin 검사. 단 OAuth 웹 경로가 쓰는 메시지가 있는지 먼저 확인 — 있으면 그 메시지만 예외 목록 |
| 2   | 새 웹 + 구버전 앱 조합에서 봉투 요청이 침묵                                                                                                                   | 기능 멈춤             | 웹은 UA 마커가 있을 때만 봉투 사용. 구버전은 마커가 없어 legacy로 간다                                                         |
| 3   | 파일 이동으로 import 경로 누락                                                                                                                                | 빌드 실패             | `pnpm typecheck` · steiger · `pnpm build`                                                                                      |
| 4   | 네이티브 추출 중 동작 변화(뒤로가기 requestId 대조 등)                                                                                                        | 뒤로가기·로그인 이상  | 로직은 복사만 하고 개선하지 않는다. 실기기 체크리스트 전후 대조                                                                |

## 검증

| 방법                                     | 내용                                                                                                                                                                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 자동                                     | `pnpm typecheck` · `pnpm lint`(steiger 포함) · `pnpm build` · (사용자) `pnpm test`                                                                                                                                                         |
| 실기기 (iOS·Android dev build, 단계마다) | ① 콜드 스타트 → 로그인 유지(READY→AUTH_TOKEN) ② 로그아웃→재실행 시 로그아웃 유지 ③ 카카오·애플 네이티브 로그인 ④ 커버 사진 선택·취소·권한 거부 ⑤ 초대 링크 복사 ⑥ 문자 공유 ⑦ Android 뒤로가기: 드로어 닫기 / 이전 화면 / 홈에서 종료 확인 |
| 구버전 대조                              | 현재 스토어 앱(또는 해당 커밋 dev build)으로 새 웹 접속 → ①~⑦ 동일 동작                                                                                                                                                                    |

## 확인 필요

1. ~~1.0.2 빌드에 같이 실을지~~ → **싣는다** (2026-12-11 사용자 결정)
2. ~~봉투 계약 위치~~ → **`@repo/types`** (2026-12-11 사용자 결정)
3. **`feat/#260/native-current-location`(미머지, 35커밋·43파일)과 충돌.** 같은 파일을 건드린다: `index.tsx` 메시지 switch, `packages/types/src/bridge.ts`, `shared/model/`에 브릿지 파일 4개 추가. `expo-location` 네이티브 모듈이라 실으려면 1.0.2 빌드가 유일한 기회다. 이 브랜치의 메시지는 아직 어떤 바이너리에도 나가지 않았으므로 legacy로 남길 필요 없이 봉투로 바로 옮길 수 있다.
4. **`@repo/types`에 테스트 실행 방법이 없다** (`package.json`에 scripts 없음, 2026-12-18 확인). 프로토콜 단위 테스트를 돌리려면 `"test": "vitest run"`을 추가해 `turbo run test`에 포함시킨다. vitest는 hoisted라 새 의존성은 없다. 다른 방법(웹 vitest에서 테스트)은 대상과 같은 폴더에 둔다는 규칙(`test-policy.md`)과 어긋난다.
5. **origin 검사가 운영 주소에서 깨지지 않는지.** `WEB_URL`은 `https://www.moyeo.app`(dev 빌드는 `https://dev.moyeo.app`)인데, WebView가 다른 주소(예: `moyeo.app` → `www` 리다이렉트 전)에서 `READY`를 보내면 로그인이 풀린다. PR A 실기기 확인 때 콜드 스타트·딥링크 진입 둘 다 본다. 외부 페이지(카카오·애플 웹 로그인)는 우리 메시지를 보내지 않으므로 예외 목록은 필요 없을 것으로 본다(추측, 같은 확인에서 검증).

## 1.0.2 빌드에 꼭 실어야 하는 것 (실측 2026-12-11)

빌드가 필요한 건 **네이티브 모듈·네이티브 설정**뿐이다. `index.tsx` 등 JS 변경은 1.0.2 런타임 위에 OTA로 이어서 보낼 수 있다.

| 항목                                         | 빌드 필요 | 근거                                                                 |
| -------------------------------------------- | --------- | -------------------------------------------------------------------- |
| www 앱 링크 (`fix/native-www-domain`)        | ✅        | associatedDomains·intentFilters                                      |
| 현재 위치 (#260)                             | ✅        | `expo-location` 모듈 + 권한 설정                                     |
| 프로필 사진 **촬영**                         | ✅ (조건) | 지금 `cameraPermission: false`. 앨범 선택만이면 불필요               |
| 브릿지 단계 1·2, UA 앱 버전                  | ❌        | JS (`applicationNameForUserAgent`도 prop). 1.0.2에 싣되 놓쳐도 OTA   |
| 크롭 · pull-to-refresh · stackflow · 상단 바 | ❌        | 웹, 또는 네이티브 JS prop (`allowsBackForwardNavigationGestures` 등) |
