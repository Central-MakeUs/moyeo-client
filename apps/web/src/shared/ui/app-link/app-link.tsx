'use client';

import type * as React from 'react';

import { useAppRouter } from '@/shared/lib/navigation';

export interface AppLinkProps extends Omit<React.ComponentProps<'a'>, 'href'> {
  href: string;
}

/**
 * 앱 안에서 다른 화면으로 가는 링크. `next/link` 대신 쓴다.
 *
 * `next/link`는 Next 라우터로만 이동해서, 스택 화면으로 가면 스택을 통째로 다시 만든다.
 * 이 링크는 `useAppRouter`로 이동해 스택 화면이면 위에 쌓는다. 새 탭 열기 같은
 * 수정 키 클릭은 브라우저 기본 동작에 맡긴다.
 */
export function AppLink({ href, onClick, ...props }: AppLinkProps): React.JSX.Element {
  const router = useAppRouter();

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    const isModifiedClick =
      event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (event.defaultPrevented || isModifiedClick) {
      return;
    }
    event.preventDefault();
    router.push(href);
  };

  return <a href={href} onClick={handleClick} {...props} />;
}
