import { afterEach, describe, expect, it, vi } from 'vitest';

import { createDisposableHistory } from './create-disposable-history';

describe('createDisposableHistory', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('만드는 순간의 주소에서 시작한다', () => {
    createDisposableHistory();
    window.history.pushState(null, '', '/meetings/9/invite?code=a');

    const { history } = createDisposableHistory();

    expect(history.location.pathname).toBe('/meetings/9/invite');
    expect(history.location.search).toBe('?code=a');
  });

  it('이동하면 location이 따라 바뀐다', () => {
    const { history } = createDisposableHistory();

    history.push('/mypage');

    expect(history.location.pathname).toBe('/mypage');
  });

  it('버린 뒤에는 뒤로가기를 받지 않는다', () => {
    const { history, dispose } = createDisposableHistory();
    const onChange = vi.fn();
    history.listen(onChange);

    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(onChange).toHaveBeenCalledTimes(1);

    dispose();
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
