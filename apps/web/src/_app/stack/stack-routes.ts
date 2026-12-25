import { makeTemplate } from '@stackflow/plugin-history-sync';

import type { StackNavigationMode } from '@/shared/lib/navigation';

export interface StackRouteDefinition {
  name: string;
  route: string;
}

export interface MatchedStackRoute {
  name: string;
  params: Record<string, string>;
}

export type StackAction =
  | { type: 'push' | 'replace'; name: string; params: Record<string, string> }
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
 * `replace`로 아래에 쌓인 화면(같은 params)에 가는 건 "그 화면으로 닫고 돌아간다"는 뜻이라,
 * 그 화면이 맨 위가 될 때까지 `pop`한다. 그대로 replace하면 스택에 같은 화면이 두 번 쌓여
 * 뒤로가기가 이미 닫은 흐름으로 되돌아간다. 예: [마이페이지, 검색, 이름]에서 마이페이지로 → 두 칸 pop.
 */
export function toStackAction(
  visibleActivities: readonly MatchedStackRoute[],
  route: MatchedStackRoute,
  mode: StackNavigationMode
): StackAction {
  if (mode === 'replace') {
    const topIndex = visibleActivities.length - 1;
    for (let index = topIndex - 1; index >= 0; index -= 1) {
      const activity = visibleActivities[index];
      if (activity && isSameRoute(activity, route)) {
        return { type: 'pop', count: topIndex - index };
      }
    }
  }
  return { type: mode, name: route.name, params: route.params };
}

function isSameRoute(a: MatchedStackRoute, b: MatchedStackRoute): boolean {
  if (a.name !== b.name) {
    return false;
  }
  const aKeys = Object.keys(a.params);
  const bKeys = Object.keys(b.params);
  return aKeys.length === bKeys.length && aKeys.every((key) => a.params[key] === b.params[key]);
}

/** stackflow params(값이 비어 있을 수 있음)를 문자열 맵으로 맞춘다. */
export function toStringParams(params: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(params).filter((entry): entry is [string, string] => entry[1] !== undefined)
  );
}
