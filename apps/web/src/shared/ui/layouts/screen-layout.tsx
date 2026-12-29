import type { ReactNode } from 'react';

import { cn } from '@/shared/lib/cn';

export interface ScreenLayoutProps {
  /** 스크롤되지 않는 상단 바. 보통 `TopAppBar`. */
  topBar?: ReactNode;
  /** 화면 아래에 고정되는 영역. 보통 `CTASection`. */
  footer?: ReactNode;
  /** 화면 전체의 배경 등. */
  className?: string;
  /** 스크롤되는 본문의 여백 등. */
  contentClassName?: string;
  /** 본문. 여기만 스크롤된다. */
  children?: ReactNode;
}

/**
 * 상단 바와 하단 영역을 고정하고 본문만 스크롤시키는 화면 틀.
 *
 * `position: fixed`를 쓰지 않는다. 스택 화면에는 전환용 `transform`이 걸려 `fixed`의 기준이
 * 뷰포트가 아니라 그 화면이 된다.
 */
export function ScreenLayout({
  topBar,
  footer,
  className,
  contentClassName,
  children,
}: ScreenLayoutProps) {
  return (
    <div data-slot="screen-layout" className={cn('flex h-dvh w-full flex-col', className)}>
      {topBar && <div className="shrink-0">{topBar}</div>}
      <main
        data-slot="screen-layout-content"
        className={cn(
          'flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-none',
          // PC 스크롤바는 본문 폭을 줄인다. 폭에 따라 높이가 바뀌는 달력에서는 스크롤할 것이 없는데도
          // 스크롤바가 남으므로, 앱처럼 폭을 차지하지 않게 숨긴다.
          '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
          contentClassName
        )}
      >
        {children}
      </main>
      {footer && <div className="shrink-0">{footer}</div>}
    </div>
  );
}
