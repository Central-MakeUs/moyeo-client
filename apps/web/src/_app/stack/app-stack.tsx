'use client';

import '@stackflow/plugin-basic-ui/index.css';

import * as React from 'react';

import type { Stack as CoreStack } from '@stackflow/core';
import { basicUIPlugin } from '@stackflow/plugin-basic-ui';
import { historySyncPlugin } from '@stackflow/plugin-history-sync';
import { basicRendererPlugin } from '@stackflow/plugin-renderer-basic';
import { stackflow } from '@stackflow/react';

import { registerStackNavigator, type StackNavigationMode } from '@/shared/lib/navigation';
import { STACK_ACTIVITIES } from './stack-activities';
import { STACK_ROUTES, stackConfig, type StackActivityName } from './stack-config';
import {
  matchStackRoute,
  toStackAction,
  toStringParams,
  type MatchedStackRoute,
  type StackRouteDefinition,
} from './stack-routes';

// Actions에는 스택을 읽는 API가 없어, 바뀔 때마다 받아 둔다. pop 판단(toStackAction)에 쓴다.
let latestStack: CoreStack | null = null;

const { Stack, actions, stepActions } = stackflow({
  config: stackConfig,
  components: STACK_ACTIVITIES,
  plugins: [
    basicRendererPlugin(),
    basicUIPlugin({ theme: 'cupertino' }),
    historySyncPlugin({ config: stackConfig, fallbackActivity: () => 'NotFound' }),
    () => ({
      key: 'moyeo-stack-snapshot',
      onInit: ({ actions: coreActions }) => {
        latestStack = coreActions.getStack();
      },
      onChanged: ({ actions: coreActions }) => {
        latestStack = coreActions.getStack();
      },
    }),
  ],
});

type ActivityParams = Parameters<typeof actions.push<StackActivityName>>[1];

function readVisibleActivities(): MatchedStackRoute[] {
  return (latestStack?.activities ?? [])
    .filter((activity) => activity.exitedBy === undefined)
    .map((activity) => ({ name: activity.name, params: toStringParams(activity.params) }));
}

function navigateStack(path: string, mode: StackNavigationMode): boolean {
  const route = matchStackRoute(path, STACK_ROUTES);
  if (!route) {
    return false;
  }

  const definition: StackRouteDefinition | undefined = STACK_ROUTES.find(
    ({ name }) => name === route.name
  );
  const action = toStackAction(readVisibleActivities(), route, mode, definition?.viewParams);
  if (action.type === 'pop') {
    actions.pop(action.count);
    return true;
  }
  if (action.type === 'replaceStep') {
    stepActions.replaceStep(action.params);
    return true;
  }
  // 이름과 params는 STACK_ROUTES의 경로 패턴에서 꺼냈으므로 등록된 activity와 그 params다.
  // URL에서 온 값이라 타입 정보가 없어 여기서 한 번만 좁힌다.
  const name = action.name as StackActivityName;
  const params = action.params as ActivityParams;
  if (action.type === 'push') {
    actions.push(name, params);
    return true;
  }
  actions.replace(name, params, { animate: action.isAnimated });
  return true;
}

/** 앱 화면 스택. `app/[...stack]`이 클라이언트에서만 렌더한다. */
export function AppStack(): React.JSX.Element {
  React.useEffect(() => registerStackNavigator(navigateStack), []);

  // AppScreen은 position: absolute라, 앱 폭(.app-shell, 최대 480px) 안에 가두는 기준 상자가 필요하다.
  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <Stack />
    </div>
  );
}
