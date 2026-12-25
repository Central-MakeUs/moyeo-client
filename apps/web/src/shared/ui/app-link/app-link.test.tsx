import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppLink } from './app-link';

const push = vi.fn();
vi.mock('@/shared/lib/navigation', () => ({ useAppRouter: () => ({ push }) }));

describe('AppLink', () => {
  beforeEach(() => {
    push.mockClear();
  });

  it('누르면 기본 이동을 막고 앱 라우터로 push 한다', async () => {
    render(<AppLink href="/mypage/withdraw">회원탈퇴</AppLink>);

    await userEvent.click(screen.getByRole('link', { name: '회원탈퇴' }));

    expect(push).toHaveBeenCalledWith('/mypage/withdraw');
  });

  it('href 를 그대로 가진 링크로 그린다', () => {
    render(<AppLink href="/legal/terms">이용약관</AppLink>);

    expect(screen.getByRole('link', { name: '이용약관' })).toHaveAttribute('href', '/legal/terms');
  });

  it('onClick 에서 기본 동작을 막으면 이동하지 않는다', async () => {
    render(
      <AppLink href="/legal/terms" onClick={(event) => event.preventDefault()}>
        이용약관
      </AppLink>
    );

    await userEvent.click(screen.getByRole('link', { name: '이용약관' }));

    expect(push).not.toHaveBeenCalled();
  });

  it('수정 키를 누른 클릭은 브라우저에 맡긴다', async () => {
    const user = userEvent.setup();
    render(<AppLink href="/legal/terms">이용약관</AppLink>);

    await user.keyboard('{Control>}');
    await user.click(screen.getByRole('link', { name: '이용약관' }));
    await user.keyboard('{/Control}');

    expect(push).not.toHaveBeenCalled();
  });
});
