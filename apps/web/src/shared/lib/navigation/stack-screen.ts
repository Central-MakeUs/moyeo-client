'use client';

import { createContext, useContext } from 'react';

export interface StackScreenState {
  /** 스택 안의 화면인가. 초대 링크·로그인 같은 Next 라우트 화면이면 `false`. */
  isInStack: boolean;
  /** 지금 맨 위에 보이는 화면인가. 스택 아래에 깔려 있는 화면은 `false`. */
  isActive: boolean;
  /** 들어오는 전환 애니메이션이 끝났나. */
  hasEntered: boolean;
  /** 이 화면을 열 때 받은 값(경로 변수 + 쿼리). `useAppSearchParams`로 읽는다. */
  params?: Record<string, string>;
  /** iOS 스와이프 뒤로를 막거나 푼다. `usePreventSwipeBack`으로 쓴다. */
  setSwipeBackPrevented?: (isPrevented: boolean) => void;
}

const OUTSIDE_STACK: StackScreenState = { isInStack: false, isActive: true, hasEntered: true };

const StackScreenContext = createContext<StackScreenState>(OUTSIDE_STACK);

/** 스택이 화면마다 자기 상태를 내려 준다. shared는 stackflow를 모르므로 값만 받는다. */
export const StackScreenProvider = StackScreenContext.Provider;

/**
 * 이 화면이 스택에서 어떤 상태인지 읽는다. Next 라우트 화면에서는 항상 "보이고 들어온" 상태다.
 *
 * 스택 아래 화면은 언마운트되지 않고 살아 있어 effect가 계속 돈다. 화면을 이동시키는
 * effect(가드·리다이렉트)는 `isActive`일 때만 실행한다.
 * 전환 중에 입력창에 포커스하면 iOS가 움직이는 화면을 밀어 올린다. 포커스는 `hasEntered` 뒤에 준다
 * (docs/work/INFRA-261219-stackflow-spike/decision.md).
 */
export function useStackScreen(): StackScreenState {
  return useContext(StackScreenContext);
}
