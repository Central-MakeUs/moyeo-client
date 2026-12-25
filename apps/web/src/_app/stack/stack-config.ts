import { defineConfig } from '@stackflow/config';

import type { StackRouteDefinition } from './stack-routes';

type NoParams = Record<string, never>;

declare module '@stackflow/config' {
  interface Register {
    Home: NoParams;
    MyPage: NoParams;
    SavedPlaceSearch: NoParams;
    SavedPlaceLabel: NoParams;
    SavedPlaceEdit: { placeId?: string };
    Withdraw: NoParams;
    Privacy: NoParams;
    Terms: NoParams;
    NotFound: NoParams;
  }
}

export type StackActivityName =
  | 'Home'
  | 'MyPage'
  | 'SavedPlaceSearch'
  | 'SavedPlaceLabel'
  | 'SavedPlaceEdit'
  | 'Withdraw'
  | 'Privacy'
  | 'Terms'
  | 'NotFound';

/**
 * 스택에 올라가는 화면과 URL.
 * Next 라우트(초대 링크·로그인 등)와 겹치는 경로는 Next가 먼저 가져가므로 여기 두지 않는다.
 */
export const STACK_ROUTES = [
  { name: 'Home', route: '/home' },
  { name: 'MyPage', route: '/mypage' },
  { name: 'SavedPlaceSearch', route: '/mypage/departure/search' },
  { name: 'SavedPlaceLabel', route: '/mypage/departure/label' },
  { name: 'SavedPlaceEdit', route: '/mypage/departure/edit' },
  { name: 'Withdraw', route: '/mypage/withdraw' },
  { name: 'Privacy', route: '/legal/privacy' },
  { name: 'Terms', route: '/legal/terms' },
  { name: 'NotFound', route: '/not-found' },
] as const satisfies readonly (StackRouteDefinition & { name: StackActivityName })[];

/** 스파이크에서 쓴 값. basic-ui cupertino 전환 시간. */
const TRANSITION_DURATION_MS = 270;

export const stackConfig = defineConfig({
  activities: STACK_ROUTES.map(({ name, route }) => ({ name, route })),
  transitionDuration: TRANSITION_DURATION_MS,
});
