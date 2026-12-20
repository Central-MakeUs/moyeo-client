export type StackNavigationMode = 'push' | 'replace';

/**
 * 경로를 스택 안에서 이동시킨다. 처리했으면 `true`, 스택에 없는 경로면 `false`를 돌려
 * 호출부가 Next 라우터로 넘기게 한다.
 */
export type StackNavigator = (path: string, mode: StackNavigationMode) => boolean;

/**
 * 스택 구현을 주입받는다. shared는 `_app`의 stackflow 설정을 import할 수 없다(의존성 주입).
 * 스택이 마운트되지 않은 화면(Next 라우트)에서는 비어 있어 모든 이동이 Next로 간다.
 */
let stackNavigator: StackNavigator | null = null;

/** @returns 등록을 해제하는 함수. 다른 스택이 그 사이 등록했다면 건드리지 않는다. */
export function registerStackNavigator(navigator: StackNavigator): () => void {
  stackNavigator = navigator;
  return () => {
    if (stackNavigator === navigator) {
      stackNavigator = null;
    }
  };
}

export function navigateInStack(path: string, mode: StackNavigationMode): boolean {
  return stackNavigator?.(path, mode) ?? false;
}
