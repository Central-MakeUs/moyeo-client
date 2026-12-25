import { defineConfig } from '@stackflow/config';

import type { StackRouteDefinition } from './stack-routes';

declare module '@stackflow/config' {
  interface Register {
    NotFound: Record<string, never>;
  }
}

export type StackActivityName = 'NotFound';

/**
 * 스택에 올라가는 화면과 URL.
 * Next 라우트(초대 링크·로그인 등)와 겹치는 경로는 Next가 먼저 가져가므로 여기 두지 않는다.
 */
export const STACK_ROUTES = [
  { name: 'NotFound', route: '/not-found' },
] as const satisfies readonly (StackRouteDefinition & { name: StackActivityName })[];

/** 스파이크에서 쓴 값. basic-ui cupertino 전환 시간. */
const TRANSITION_DURATION_MS = 270;

export const stackConfig = defineConfig({
  activities: STACK_ROUTES.map(({ name, route }) => ({ name, route })),
  transitionDuration: TRANSITION_DURATION_MS,
});
