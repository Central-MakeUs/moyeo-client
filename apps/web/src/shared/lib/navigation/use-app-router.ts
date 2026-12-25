'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';

import { navigateInStack } from './stack-navigator';

export interface AppRouter {
  push: (path: string) => void;
  replace: (path: string) => void;
  back: () => void;
}

/**
 * 화면 이동은 이 훅으로만 한다.
 *
 * 앱 화면은 stackflow 스택 안에, 입구 화면(초대 링크·로그인 등)은 Next 라우트에 있다.
 * 호출부는 경로만 넘기고, 그 경로가 스택 화면이면 stackflow가, 아니면 Next가 이동시킨다.
 */
export function useAppRouter(): AppRouter {
  const router = useRouter();

  return useMemo(
    () => ({
      push: (path: string) => {
        if (navigateInStack(path, 'push')) {
          return;
        }
        router.push(path);
      },
      replace: (path: string) => {
        if (navigateInStack(path, 'replace')) {
          return;
        }
        router.replace(path);
      },
      // 스택에서도 브라우저 기록을 되돌리면 history-sync가 popstate를 받아 pop한다.
      back: () => router.back(),
    }),
    [router]
  );
}
