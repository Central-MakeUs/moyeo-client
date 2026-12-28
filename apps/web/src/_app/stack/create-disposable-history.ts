import { createBrowserHistory, type BrowserHistory } from 'history';

export interface DisposableHistory {
  history: BrowserHistory;
  /** 등록된 리스너를 모두 뗀다. 스택을 버릴 때 부른다. */
  dispose: () => void;
}

/**
 * 스택과 수명을 같이하는 브라우저 기록.
 *
 * history-sync는 뒤로가기 리스너를 떼는 방법을 주지 않는다. 그대로 두면 이미 사라진 스택이 Next
 * 화면의 뒤로가기까지 받아 오류를 던지고 기록을 건드린다.
 */
export function createDisposableHistory(): DisposableHistory {
  const history = createBrowserHistory();
  const unlisteners = new Set<() => void>();

  const listen: BrowserHistory['listen'] = (listener) => {
    const unlisten = history.listen(listener);
    unlisteners.add(unlisten);
    return () => {
      unlisteners.delete(unlisten);
      unlisten();
    };
  };

  return {
    // action·location은 getter라 펼치면 처음 값으로 굳는다. 원본을 그대로 잇는다.
    history: Object.create(history, { listen: { value: listen } }) as BrowserHistory,
    dispose: () => {
      unlisteners.forEach((unlisten) => unlisten());
      unlisteners.clear();
    },
  };
}
