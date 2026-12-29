import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import {
  mobileShellParameters,
  mobileViewportGlobals,
  withAppShell,
  withCenteredLayout,
} from '~storybook/presets/mobile-shell';

import { IconButton } from '../icon-button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './dropdown-menu';

const meta = {
  title: 'Primitives/DropdownMenu',
  tags: ['autodocs'],
  parameters: { ...mobileShellParameters },
  globals: mobileViewportGlobals,
  decorators: [withCenteredLayout, withAppShell],
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

/** 더보기(⋮) 버튼 바로 아래에 뜹니다. 되돌릴 수 없는 동작은 `destructive`로 구분합니다. */
export const Default: Story = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton icon="kebab" aria-label="더보기" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>링크 복사하기</DropdownMenuItem>
        <DropdownMenuItem>닉네임 수정하기</DropdownMenuItem>
        <DropdownMenuItem variant="destructive">약속 삭제</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

/** 지금 쓸 수 없는 항목은 흐리게 두고 눌리지 않게 합니다. */
export const DisabledItem: Story = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton icon="kebab" aria-label="더보기" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>링크 복사하기</DropdownMenuItem>
        <DropdownMenuItem disabled>닉네임 수정하기</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};
