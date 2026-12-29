import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent, { PointerEventsCheckLevel } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './dropdown-menu';

function renderMenu(onDelete = vi.fn()) {
  render(
    <DropdownMenu>
      <DropdownMenuTrigger>더보기</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>링크 복사하기</DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={onDelete}>
          약속 삭제
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
  return { onDelete, trigger: screen.getByRole('button', { name: '더보기' }) };
}

describe('DropdownMenu', () => {
  it('버튼을 누르면 메뉴가 열리고, 항목을 고르면 onSelect가 한 번 호출되고 닫힌다', async () => {
    const user = userEvent.setup();
    const { onDelete, trigger } = renderMenu();

    await user.click(trigger);
    await user.click(await screen.findByRole('menuitem', { name: '약속 삭제' }));

    expect(onDelete).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  it('손가락이 닿기만 하고 누르지 않으면(스크롤) 메뉴가 열리지 않는다', () => {
    const { trigger } = renderMenu();

    fireEvent.pointerDown(trigger, { button: 0, pointerType: 'touch' });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('바깥을 누르면 손을 뗄 때 닫힌다(닿는 순간 닫히면 밑의 버튼까지 눌린다)', async () => {
    const user = userEvent.setup();
    const { trigger } = renderMenu();
    await user.click(trigger);
    await screen.findByRole('menu');
    const backdrop = document.querySelector('[data-slot="dropdown-menu-backdrop"]')!;

    fireEvent.pointerDown(backdrop, { button: 0, pointerType: 'touch' });
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.click(backdrop);
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  it('바깥을 눌러 닫으면 버튼에 포커스가 남지 않는다', async () => {
    // jsdom에는 Tailwind CSS가 없어 막의 `pointer-events-auto`가 먹지 않는다. 누를 수 있는지 검사를 끈다.
    const user = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });
    const { trigger } = renderMenu();
    await user.click(trigger);
    await screen.findByRole('menu');

    await user.click(document.querySelector('[data-slot="dropdown-menu-backdrop"]')!);

    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    // Radix는 닫힌 다음 틱에 포커스를 돌려준다. 그 뒤에 확인해야 의미가 있다.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(trigger).not.toHaveFocus();
  });

  it('키보드로 열고 Escape로 닫으면 버튼으로 포커스가 돌아온다', async () => {
    const user = userEvent.setup();
    const { trigger } = renderMenu();

    trigger.focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });
});
