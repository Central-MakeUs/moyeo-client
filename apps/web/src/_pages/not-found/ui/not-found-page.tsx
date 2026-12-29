import type * as React from 'react';

import { BackButton, NotFoundSection, TopAppBar } from '@/shared/ui';
import { ScreenLayout } from '@/shared/ui/layouts';

export function NotFoundPage(): React.JSX.Element {
  return (
    <ScreenLayout
      contentClassName="items-center justify-center"
      topBar={<TopAppBar leading={<BackButton />} />}
    >
      <div className="-translate-y-[22px]">
        <NotFoundSection message="존재하지 않는 페이지입니다" actionLabel="홈으로 가기" href="/" />
      </div>
    </ScreenLayout>
  );
}
