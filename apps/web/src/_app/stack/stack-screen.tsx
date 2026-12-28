'use client';

import * as React from 'react';

import { AppScreen } from '@stackflow/plugin-basic-ui';
import { useActivity } from '@stackflow/react';

import { StackScreenProvider, type StackScreenState } from '@/shared/lib/navigation';

import { ProtectedGuard } from '../guards/protected-guard';
import { toStringParams } from './stack-routes';
import { useRefetchOnReturn } from './use-refetch-on-return';

export interface StackScreenProps {
  children: React.ReactNode;
  /** 로그인이 필요한 화면이면 `true`. 화면마다 가드를 둔다(공개 화면과 한 스택에 섞이므로). */
  isProtected?: boolean;
}

/**
 * 스택 화면 한 장의 틀. 전환·스와이프 틀(`AppScreen`)을 씌우고, 이 화면의 상태
 * (맨 위인지, 전환이 끝났는지)를 아래 컴포넌트가 `useStackScreen`으로 읽게 내려 준다.
 */
export function StackScreen({
  children,
  isProtected = false,
}: StackScreenProps): React.JSX.Element {
  const activity = useActivity();
  const isActive = activity.isActive;
  const hasEntered = activity.transitionState === 'enter-done';
  const { params } = activity;
  const [isSwipeBackPrevented, setSwipeBackPrevented] = React.useState(false);
  useRefetchOnReturn(isActive);

  const screenState = React.useMemo<StackScreenState>(
    () => ({
      isInStack: true,
      isActive,
      hasEntered,
      params: toStringParams(params),
      setSwipeBackPrevented,
    }),
    [isActive, hasEntered, params]
  );

  // 화면을 미리 별도 레이어로 올려, 움직이는 동안 브라우저가 다시 그리지 않고 옮기기만 하게 한다.
  // 빠지면 반 픽셀 위치에 그려진 가장자리로 아래 화면의 어두운 덮개가 비쳐 회색 선이 보이고,
  // 스와이프 백 중 아래 화면이 흔들린다(스파이크 app-stack.css에서 옮김).
  return (
    <AppScreen
      preventSwipeBack={isSwipeBackPrevented}
      className="[&>*]:will-change-transform [&>*]:backface-hidden"
    >
      <StackScreenProvider value={screenState}>
        {isProtected ? <ProtectedGuard>{children}</ProtectedGuard> : children}
      </StackScreenProvider>
    </AppScreen>
  );
}
