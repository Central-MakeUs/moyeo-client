import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  isStackAtRoot,
  navigateInStack,
  registerStackNavigator,
  type StackNavigator,
} from './stack-navigator';

function createNavigator(overrides: Partial<StackNavigator> = {}): StackNavigator {
  return { navigate: () => true, isAtRoot: () => false, ...overrides };
}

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
    const navigate = vi.fn(() => true);
    unregister = registerStackNavigator(createNavigator({ navigate }));

    expect(navigateInStack('/home', 'replace')).toBe(true);
    expect(navigate).toHaveBeenCalledWith('/home', 'replace');
  });

  it('해제하면 다시 false 를 돌려준다', () => {
    registerStackNavigator(createNavigator())();

    expect(navigateInStack('/home', 'push')).toBe(false);
  });

  it('다른 스택이 나중에 등록됐으면 먼저 받은 해제 함수가 그 스택을 지우지 않는다', () => {
    const release = registerStackNavigator(createNavigator());
    unregister = registerStackNavigator(createNavigator());
    release();

    expect(navigateInStack('/home', 'push')).toBe(true);
  });
});

describe('isStackAtRoot', () => {
  it('등록된 스택이 없으면 null 을 돌려준다', () => {
    expect(isStackAtRoot()).toBeNull();
  });

  it('등록된 스택이 있으면 그 답을 돌려준다', () => {
    const unregister = registerStackNavigator(createNavigator({ isAtRoot: () => true }));

    expect(isStackAtRoot()).toBe(true);
    unregister();
  });
});
