export type StackNavigationMode = 'push' | 'replace';

export interface StackNavigator {
  /**
   * 경로를 스택 안에서 이동시킨다. 처리했으면 `true`, 스택에 없는 경로면 `false`를 돌려
   * 호출부가 Next 라우터로 넘기게 한다.
   */
  navigate: (path: string, mode: StackNavigationMode) => boolean;
  /** 맨 위 화면이 더 뒤로 갈 곳이 없는 시작 화면인가. */
  isAtRoot: () => boolean;
}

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
  return stackNavigator?.navigate(path, mode) ?? false;
}

/**
 * 지금 맨 위 화면이 시작 화면인가. 스택이 없는 Next 화면이면 `null`.
 *
 * 주소로 판단하면 안 된다. 스택은 닫히는 전환이 끝난 뒤에 주소를 바꾼다.
 */
export function isStackAtRoot(): boolean | null {
  return stackNavigator?.isAtRoot() ?? null;
}
