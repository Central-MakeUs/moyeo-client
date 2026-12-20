import { afterEach, describe, expect, it, vi } from 'vitest';

import { navigateInStack, registerStackNavigator } from './stack-navigator';

describe('navigateInStack', () => {
  let unregister: (() => void) | undefined;

  afterEach(() => {
    unregister?.();
    unregister = undefined;
  });

  it('등록된 스택이 없으면 false 를 돌려준다', () => {
    expect(navigateInStack('/home', 'push')).toBe(false);
  });

  it('등록된 스택이 있으면 경로와 방식을 넘기고 그 결과를 돌려준다', () => {
    const navigator = vi.fn(() => true);
    unregister = registerStackNavigator(navigator);

    expect(navigateInStack('/home', 'replace')).toBe(true);
    expect(navigator).toHaveBeenCalledWith('/home', 'replace');
  });

  it('해제하면 다시 false 를 돌려준다', () => {
    registerStackNavigator(() => true)();

    expect(navigateInStack('/home', 'push')).toBe(false);
  });

  it('다른 스택이 나중에 등록됐으면 먼저 받은 해제 함수가 그 스택을 지우지 않는다', () => {
    const release = registerStackNavigator(() => true);
    unregister = registerStackNavigator(() => true);
    release();

    expect(navigateInStack('/home', 'push')).toBe(true);
  });
});
