import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { DraggableCalendar, type DraggableCalendarProps } from './draggable-calendar';

// 문서 기준월: 2026년 7월.
const JULY_2026 = new Date(2026, 6, 1);
const d = (day: number) => new Date(2026, 6, day);

/**
 * 여러 날짜를 탭이나 드래그로 선택/해제하는 달력입니다.
 * 드래그가 달력 밖으로 나가면 가장 가까운 날짜까지 선택됩니다.
 * 동작 검증은 `draggable-calendar.test.tsx` 에 있고, 이 문서는 대표 상태를 보여줍니다.
 */
const meta = {
  title: 'Primitives/DraggableCalendar',
  component: DraggableCalendar,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  // 달력은 부모 폭을 채운다. 앱과 같은 320px(360 화면 − 좌우 여백 20px)로 보여준다.
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  args: {
    value: [],
    onChange: () => {},
    month: JULY_2026,
  },
  // Storybook은 대표 상태 문서다. 컨트롤로 의미 있는 건 maxSelectedDays(개수)뿐이라
  // 그것만 number 컨트롤로 노출하고, Date·함수형 props는 Controls 표에서 숨긴다.
  argTypes: {
    maxSelectedDays: {
      control: { type: 'number' },
      description: '최대 선택 가능 일수(개수). 미주입 시 무제한.',
    },
    value: { table: { disable: true } },
    onChange: { table: { disable: true } },
    isDateDisabled: { table: { disable: true } },
    month: { table: { disable: true } },
    onMonthChange: { table: { disable: true } },
    onLimitExceeded: { table: { disable: true } },
    className: { table: { disable: true } },
  },
} satisfies Meta<typeof DraggableCalendar>;

export default meta;

type Story = StoryObj<typeof meta>;

function StatefulDraggableCalendar({
  initialValue = [],
  isDateDisabled,
  maxSelectedDays,
  showLimitExceededCount = false,
}: {
  initialValue?: Date[];
  isDateDisabled?: DraggableCalendarProps['isDateDisabled'];
  maxSelectedDays?: DraggableCalendarProps['maxSelectedDays'];
  showLimitExceededCount?: boolean;
}) {
  const [value, setValue] = useState<Date[]>(initialValue);
  const [month, setMonth] = useState<Date>(JULY_2026);
  const [limitExceededCount, setLimitExceededCount] = useState(0);

  return (
    <div className="flex flex-col gap-3">
      <DraggableCalendar
        value={value}
        onChange={setValue}
        isDateDisabled={isDateDisabled}
        month={month}
        onMonthChange={setMonth}
        maxSelectedDays={maxSelectedDays}
        onLimitExceeded={() => setLimitExceededCount((count) => count + 1)}
      />
      {showLimitExceededCount && (
        <p className="text-center text-sm text-muted-foreground" aria-live="polite">
          선택 개수 초과 알림: {limitExceededCount}회
        </p>
      )}
    </div>
  );
}

/** 기본 사용 흐름 — 날짜를 탭하면 선택이 누적되고, 다시 탭하면 해제됩니다. */
export const Default: Story = {
  render: () => <StatefulDraggableCalendar />,
};

/** 여러 날짜가 선택된 상태입니다. 선택된 날은 강조되어 표시됩니다. */
export const WithSelectedDates: Story = {
  render: () => <StatefulDraggableCalendar initialValue={[d(15), d(20), d(25)]} />,
};

/** 특정 날짜를 선택 불가로 막은 경우입니다. 7/10 이전이 비활성화 된 예제로 비활성 일자는 선택이 불가능합니다. */
export const DisabledDates: Story = {
  render: () => <StatefulDraggableCalendar isDateDisabled={(date) => date < d(10)} />,
};

/**
 * 선택 가능한 날짜 개수를 최대 21개로 제한합니다.
 * 7/1에서 7/25까지 드래그하면 anchor부터 21개(7/21)까지만 채워지고, 21개가 선택된 뒤 새 날짜를 탭하면 추가가 거부됩니다.
 * 제한이 실제 적용될 때마다 `onLimitExceeded`가 한 번 호출됩니다.
 */
export const MaxSelect21Days: Story = {
  args: { maxSelectedDays: 21 },
  render: (args) => (
    <StatefulDraggableCalendar maxSelectedDays={args.maxSelectedDays} showLimitExceededCount />
  ),
};
