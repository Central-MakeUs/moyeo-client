'use client';

import '@stackflow/plugin-basic-ui/index.css';

import * as React from 'react';

import type { Stack as CoreStack } from '@stackflow/core';
import { basicUIPlugin } from '@stackflow/plugin-basic-ui';
import { historySyncPlugin } from '@stackflow/plugin-history-sync';
import { basicRendererPlugin } from '@stackflow/plugin-renderer-basic';
import { stackflow } from '@stackflow/react';

import {
  registerStackNavigator,
  type StackNavigationMode,
  type StackNavigator,
} from '@/shared/lib/navigation';
import { createDisposableHistory } from './create-disposable-history';
import { STACK_ACTIVITIES } from './stack-activities';
import { ROOT_ACTIVITY, STACK_ROUTES, stackConfig, type StackActivityName } from './stack-config';
import {
  matchStackRoute,
  toStackAction,
  toStringParams,
  type StackRouteDefinition,
  type VisibleActivity,
} from './stack-routes';

interface AppStackInstance {
  Stack: React.ComponentType;
  navigator: StackNavigator;
  dispose: () => void;
}

/**
 * 스택 하나를 만든다. 첫 화면은 만드는 순간의 주소로 정해진다.
 *
 * 모듈에서 한 번만 만들면 안 된다. Next 화면(약속 만들기 등)에 나갔다가 다른 주소로 돌아와도
 * history-sync가 처음 읽은 주소와 기록을 그대로 써서, 주소와 다른 화면을 그린다.
 */
function createAppStack(): AppStackInstance {
  // Actions에는 스택을 읽는 API가 없어, 바뀔 때마다 받아 둔다. pop 판단(toStackAction)에 쓴다.
  let latestStack: CoreStack | null = null;
  const { history, dispose } = createDisposableHistory();

  const { Stack, actions, stepActions } = stackflow({
    config: stackConfig,
    components: STACK_ACTIVITIES,
    plugins: [
      basicRendererPlugin(),
      basicUIPlugin({ theme: 'cupertino' }),
      historySyncPlugin({ config: stackConfig, fallbackActivity: () => 'NotFound', history }),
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

  const readVisibleActivities = (): VisibleActivity[] =>
    (latestStack?.activities ?? [])
      .filter((activity) => activity.exitedBy === undefined)
      .map((activity) => ({
        name: activity.name,
        params: toStringParams(activity.params),
        previousSteps: activity.steps.slice(0, -1).map((step) => toStringParams(step.params)),
      }));

  const navigate = (path: string, mode: StackNavigationMode): boolean => {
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
    if (action.type === 'none') {
      return true;
    }
    if (action.type === 'pushStep') {
      stepActions.pushStep(action.params);
      return true;
    }
    if (action.type === 'popStep') {
      for (let popped = 0; popped < action.count; popped += 1) {
        stepActions.popStep();
      }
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
  };

  const isAtRoot = (): boolean => readVisibleActivities().at(-1)?.name === ROOT_ACTIVITY;

  return { Stack, navigator: { navigate, isAtRoot }, dispose };
}

/** 앱 화면 스택. `app/[...stack]`이 클라이언트에서만 렌더한다. */
export function AppStack(): React.JSX.Element {
  const [stack, setStack] = React.useState<AppStackInstance | null>(null);

  // 렌더 중에는 Next가 아직 주소를 바꾸기 전일 수 있다. 주소가 바뀐 뒤인 effect에서 만든다.
  React.useEffect(() => {
    const created = createAppStack();
    const unregister = registerStackNavigator(created.navigator);
    setStack(created);
    return () => {
      unregister();
      created.dispose();
    };
  }, []);

  // AppScreen은 position: absolute라, 앱 폭(.app-shell, 최대 480px) 안에 가두는 기준 상자가 필요하다.
  return (
    <div className="relative h-dvh w-full overflow-hidden">{stack ? <stack.Stack /> : null}</div>
  );
}
