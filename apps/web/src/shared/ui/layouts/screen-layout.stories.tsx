import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Button } from '@/shared/ui/button';
import { CTASection } from '@/shared/ui/cta-section';
import { TopAppBar } from '@/shared/ui/top-app-bar';

import { ScreenLayout } from './screen-layout';

const meta = {
  title: 'Shared/Layouts/ScreenLayout',
  component: ScreenLayout,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ScreenLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 본문이 길어도 상단 바와 하단 버튼은 제자리에 있다. */
export const Default: Story = {
  args: {
    className: 'bg-white',
    contentClassName: 'gap-4 px-5',
    topBar: <TopAppBar title="화면 제목" />,
    footer: <CTASection primaryAction={<Button fullWidth>저장</Button>} />,
    children: Array.from({ length: 30 }, (_, index) => <p key={index}>본문 {index + 1}</p>),
  },
};
