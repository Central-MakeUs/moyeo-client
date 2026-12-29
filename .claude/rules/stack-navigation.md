---
paths:
  - 'apps/web/src/**/*.tsx'
  - 'apps/web/src/_app/stack/**'
  - 'apps/web/src/shared/lib/navigation/**'
  - 'apps/web/app/**'
---

# 화면 이동 — stackflow 스택

앱 화면은 stackflow 스택에 쌓이고, 입구 화면(초대 링크·로그인·온보딩·닉네임)은 Next 라우트다.
스택은 `app/[...stack]/page.tsx` 하나가 클라이언트에서만 그린다. 결정 근거는 `docs/work/INFRA-261219-stackflow-spike/decision.md`.

---

## 1. 이동은 `@/shared/lib/navigation`의 훅으로만

| 하려는 것         | 쓰는 것                                        | 스택 화면에서 쓰지 않는 것                         |
| ----------------- | ---------------------------------------------- | -------------------------------------------------- |
| 이동              | `useAppRouter()`의 `push` · `replace` · `back` | `next/navigation`의 `useRouter`                    |
| 링크              | `AppLink` (`@/shared/ui`)                      | `next/link`                                        |
| 쿼리·경로 값 읽기 | `useAppSearchParams()`                         | `useSearchParams` · `useParams`                    |
| 이 화면의 상태    | `useStackScreen()`                             | `usePathname`으로 지금 화면인지 추측하기           |
| 나가기 전에 확인  | `useBackHandler` + `usePreventSwipeBack`       | 둘 중 하나만 쓰기 (스와이프는 앞의 것을 안 거친다) |

- `useAppRouter`는 스택 경로면 stackflow로, 아니면 Next로 보낸다. 호출부는 경로만 넘긴다.
  Next `useRouter`로 스택 경로에 가면 **스택을 통째로 새로 만든다**
- `useSearchParams`는 지금 주소를 따라간다. 뒤로 가는 순간 주소가 먼저 바뀌어, 아직 밀려나는 화면이 자기 값을 잃는다
- `@stackflow/*`는 `_app/stack`에서만 import한다. 하위 레이어는 위 훅만 안다
- `/`로 보내는 것은 의도된 예외다. 로그인 여부를 가르는 Next 입구 화면이라 Next가 이동시킨다

## 2. 새 앱 화면 추가

1. 화면을 `_pages/{slice}`에 만든다
2. `_app/stack/stack-config.ts` — `Register` 타입, `StackActivityName`, `STACK_ROUTES`에 추가.
   구체적인 경로를 `:param`이 있는 경로보다 먼저 둔다. 탭·단계처럼 **같은 화면 안에서** 바뀌는 값은 `viewParams`
3. `_app/stack/stack-activities.tsx` — `StackScreen`으로 감싸 등록. 로그인이 필요하면 `isProtected`

`app/`에 같은 경로의 `page.tsx`를 만들지 않는다. Next가 먼저 가져가 스택 밖 화면이 된다.

## 3. ⚠️ 아래 깔린 화면은 언마운트되지 않는다

위에 다른 화면이 올라와도 아래 화면의 effect·구독·타이머는 계속 돈다.

- **이동·토스트를 일으키는 effect는 `isActive`일 때만** 실행한다. 안 그러면 보이지 않는 화면이 사용자를 다른 곳으로 보낸다
- 화면을 나갈 때 비울 값은 언마운트에서 비운다. 이동 직전에 비우면 밀려나는 화면이 빈 내용을 그린다

```tsx
// ❌ 위에 다른 화면이 있어도 실행된다
useEffect(() => {
  if (isLimitReached) {
    router.replace('/mypage');
  }
}, [isLimitReached, router]);

// ✅
const { isActive } = useStackScreen();
useEffect(() => {
  if (isActive && isLimitReached) {
    router.replace('/mypage');
  }
}, [isActive, isLimitReached, router]);
```

## 4. 전환 중에는 무거운 일을 하지 않는다

화면이 들어오는 약 0.3초 동안 메인 스레드를 막으면 전환이 끊긴다.

- 포커스(키보드 올리기)·지도 SDK·큰 목록 렌더는 `hasEntered` 뒤로 미룬다
- 스택 밖(Next 라우트)에서도 쓰는 컴포넌트는 `isInStack`이 `false`일 때의 동작을 함께 정한다

## 5. 주소로 지금 화면을 판단하지 않는다

스택은 닫히는 전환이 끝난 뒤에 주소를 바꾼다. 그 사이의 `location`·`usePathname`은 이전 화면을 가리킨다.
시작 화면인지는 `isStackAtRoot()`로 묻는다 (`_app/providers/native-back-provider.tsx`).
