상태: 진행

# INFRA-295 · Next.js 16.4.6 → 16.5.1

> 이슈 #295(의존성 업그레이드)의 후속 웹 패치. 범위 기준 `origin/develop`. 전용 브랜치 `chore/#295/next-16.5` (워크트리 `moyeo-front-next`)

## 목표 / 비목표

- **목표**: `apps/web`·`apps/docs`의 Next와 `@next/eslint-plugin-next`를 16.5.1로 올린다
- **비목표**: React·Storybook 등 다른 의존성 갱신, Next 신기능 도입 (`<Link prefetch="navigation">` 등)

## 근거

- 16.5.0 릴리스 노트(2026-12-02): 내부 최적화·버그 수정 위주. 이 레포가 쓰는 API에 대한 breaking change 없음
- lockfile 변경은 next의 하위 의존성(sharp 0.35.5→0.35.6, `@next/swc-*`, `@swc/helpers`)과 next를 peer로 갖는 storybook 항목 재계산뿐

## 순서

- [x] `next` 16.5.1 (web·docs), `@next/eslint-plugin-next` ^16.5.1
- [x] `pnpm typecheck` ✅ · `pnpm lint`(steiger 포함) ✅ · web·docs `build` ✅
- [ ] (사용자) `pnpm test`
- [ ] 라우트 진입 확인 (아래)

## 검증

| 방법        | 내용                                                                                           |
| ----------- | ---------------------------------------------------------------------------------------------- |
| 자동        | 위 체크리스트                                                                                  |
| 라우트 진입 | `pnpm dev` → `/` 홈 · `/i/<초대코드>`(서버 렌더·OG 메타) · 모임 생성 위저드 · 로그인 콜백 화면 |
| 배포 후     | Vercel preview에서 `/i/<초대코드>`의 `og:title`이 모임 이름인지 (서버 렌더 경로 회귀 확인)     |

## 리스크

| 리스크                         | 대응                                                      |
| ------------------------------ | --------------------------------------------------------- |
| 서버 렌더·메타데이터 경로 회귀 | preview에서 초대 링크 OG 확인. 문제 시 이 브랜치만 revert |
