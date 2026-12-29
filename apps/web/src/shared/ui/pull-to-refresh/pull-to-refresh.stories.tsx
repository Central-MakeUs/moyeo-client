import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { RefreshIndicator } from './refresh-indicator';

const meta = {
  title: 'Primitives/PullToRefresh',
  component: RefreshIndicator,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    progress: { control: { type: 'range', min: 0, max: 1, step: 0.01 } },
  },
} satisfies Meta<typeof RefreshIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 당긴 만큼 원이 채워진다. */
export const Pulling: Story = { args: { progress: 0.6, isRefreshing: false } };

/** 놓으면 새로고침이 끝날 때까지 돈다. */
export const Refreshing: Story = { args: { progress: 1, isRefreshing: true } };
