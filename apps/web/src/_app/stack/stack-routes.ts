import { makeTemplate } from '@stackflow/plugin-history-sync';

import type { StackNavigationMode } from '@/shared/lib/navigation';

export interface StackRouteDefinition {
  name: string;
  route: string;
  /**
   * 화면 안의 상태를 담은 값(예: 현황의 `tab`, 약속 만들기의 `step`). 이 값만 다르면 같은 화면으로 본다.
   * 비우면 params가 전부 같아야 같은 화면이다.
   */
  viewParams?: readonly string[];
}

export interface MatchedStackRoute {
  name: string;
  params: Record<string, string>;
}

/** 스택에 쌓여 있는 화면. */
export interface VisibleActivity extends MatchedStackRoute {
  /** 이 화면 안에서 지나온 단계의 params. 지금 단계는 빼고, 오래된 것부터. */
  previousSteps?: readonly Record<string, string>[];
}

export type StackAction =
  | { type: 'push'; name: string; params: Record<string, string> }
  | { type: 'replace'; name: string; params: Record<string, string>; isAnimated: boolean }
  | { type: 'pushStep'; params: Record<string, string> }
  | { type: 'replaceStep'; params: Record<string, string> }
  | { type: 'popStep'; count: number }
  | { type: 'none' }
  | { type: 'pop'; count: number };

/** 경로가 스택 화면이면 그 화면과 params(경로 변수 + 쿼리)를, 아니면 `null`을 돌려준다. */
export function matchStackRoute(
  path: string,
  definitions: readonly StackRouteDefinition[]
): MatchedStackRoute | null {
  for (const definition of definitions) {
    const params = makeTemplate({ path: definition.route }).parse(path);
    if (params) {
      return { name: definition.name, params: toStringParams(params) };
    }
  }
  return null;
}

/**
 * `replace`로 아래에 쌓인 같은 화면에 가는 건 "그 화면으로 닫고 돌아간다"는 뜻이라,
 * 그 화면이 맨 위가 될 때까지 `pop`한다. 그대로 replace하면 스택에 같은 화면이 두 번 쌓여
 * 뒤로가기가 이미 닫은 흐름으로 되돌아간다. 예: [마이페이지, 검색, 이름]에서 마이페이지로 → 두 칸 pop.
 *
 * 지금 화면에서 `viewParams`만 바꾸는 이동은 화면을 새로 만들지 않고 단계(step)만 바꾼다.
 * `push`는 단계를 쌓고, `replace`는 지나온 단계로 가면 거기까지 되돌리고 아니면 갈아끼운다.
 * 이미 그 단계면 아무것도 하지 않는다. 버튼을 연달아 누르면 같은 이동이 두 번 온다.
 *
 * 아래에 화면이 없으면(새로고침·주소로 진입) 전환 효과를 끈다. 상위 화면으로 닫는 이동인데도
 * 새 화면이 오른쪽에서 들어와 앞으로 가는 것처럼 보인다.
 */
export function toStackAction(
  visibleActivities: readonly VisibleActivity[],
  route: MatchedStackRoute,
  mode: StackNavigationMode,
  viewParams: readonly string[] = []
): StackAction {
  const topIndex = visibleActivities.length - 1;
  const top = visibleActivities[topIndex];
  if (viewParams.length > 0 && top && isSameRoute(top, route, viewParams)) {
    return toStepAction(top, route, mode);
  }

  if (mode === 'replace') {
    for (let index = topIndex - 1; index >= 0; index -= 1) {
      const activity = visibleActivities[index];
      if (activity && isSameRoute(activity, route, viewParams)) {
        return { type: 'pop', count: topIndex - index };
      }
    }
    return {
      type: 'replace',
      name: route.name,
      params: route.params,
      isAnimated: topIndex > 0,
    };
  }
  return { type: 'push', name: route.name, params: route.params };
}

function toStepAction(
  top: VisibleActivity,
  route: MatchedStackRoute,
  mode: StackNavigationMode
): StackAction {
  if (isSameRoute(top, route)) {
    return { type: 'none' };
  }
  if (mode === 'push') {
    return { type: 'pushStep', params: route.params };
  }

  const previousSteps = top.previousSteps ?? [];
  for (let index = previousSteps.length - 1; index >= 0; index -= 1) {
    const params = previousSteps[index];
    if (params && isSameRoute({ name: top.name, params }, route)) {
      return { type: 'popStep', count: previousSteps.length - index };
    }
  }
  return { type: 'replaceStep', params: route.params };
}

function isSameRoute(
  a: MatchedStackRoute,
  b: MatchedStackRoute,
  ignoredParams: readonly string[] = []
): boolean {
  if (a.name !== b.name) {
    return false;
  }
  const toComparedKeys = (params: Record<string, string>) =>
    Object.keys(params).filter((key) => !ignoredParams.includes(key));
  const aKeys = toComparedKeys(a.params);
  const bKeys = toComparedKeys(b.params);
  return aKeys.length === bKeys.length && aKeys.every((key) => a.params[key] === b.params[key]);
}

/** stackflow params(값이 비어 있을 수 있음)를 문자열 맵으로 맞춘다. */
export function toStringParams(params: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(params).filter((entry): entry is [string, string] => entry[1] !== undefined)
  );
}
