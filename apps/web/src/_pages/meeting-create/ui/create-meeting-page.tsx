'use client';

import * as React from 'react';

import {
  BackButton,
  BasicStep,
  CoverStep,
  DeadlineStep,
  DepartureStep,
  ScheduleDatesStep,
  ScheduleTimesStep,
  TimeRangeStep,
  useStepAdvance,
  useStepGuard,
  useStepTransition,
  useWizardStep,
  WizardProgress,
  type StepDirection,
  type StepKey,
} from '@/features/meeting/create-meeting';
import { cn } from '@/shared/lib/cn';
import {
  StackScreenProvider,
  useAppRouter,
  usePreventSwipeBack,
  useStackScreen,
} from '@/shared/lib/navigation';
import { TopAppBar } from '@/shared/ui';

import { CreatedStep } from './created-step';

const DEPARTURE_SEARCH_PATH = '/meetings/new/departure/search';

/**
 * 버튼으로 단계를 옮길 때 새 내용이 들어오는 방향. 상단바·진행 바·`다음` 버튼은 움직이지 않는다.
 * 같은 버튼이 흐려졌다 다시 나타나면 깜빡이는 것처럼 보인다.
 */
const STEP_ENTER_CLASS: Record<StepDirection, string> = {
  forward:
    '**:data-[slot=step-content]:animate-in **:data-[slot=step-content]:duration-250 **:data-[slot=step-content]:ease-out **:data-[slot=step-content]:fade-in **:data-[slot=step-content]:slide-in-from-right-16 motion-reduce:**:data-[slot=step-content]:animate-none',
  backward:
    '**:data-[slot=step-content]:animate-in **:data-[slot=step-content]:duration-250 **:data-[slot=step-content]:ease-out **:data-[slot=step-content]:fade-in **:data-[slot=step-content]:slide-in-from-left-16 motion-reduce:**:data-[slot=step-content]:animate-none',
};

/**
 * 약속 만들기 위저드(CRT-02 ~ CRT-06, 주최자의 INV-02 · INV-03).
 *
 * 화면 하나가 모든 단계를 그린다. 상단바와 진행 바는 그대로 있고 단계 내용만 바뀐다. 단계마다
 * 화면을 나누면 진행 바까지 함께 밀려 차오르는 느낌이 깨진다.
 */
export function CreateMeetingPage(): React.JSX.Element {
  // useSearchParams를 쓰므로 Suspense 경계가 필요하다.
  return (
    <React.Suspense fallback={null}>
      <CreateMeetingContent />
    </React.Suspense>
  );
}

function CreateMeetingContent(): React.JSX.Element {
  const step = useWizardStep();
  const isAllowed = useStepGuard(step);
  const screenRef = React.useRef<HTMLDivElement>(null);
  // 스택의 스와이프는 이전 단계가 아니라 위저드 전체를 닫는다. 막고, 한 단계만 되돌린다.
  usePreventSwipeBack(true);
  const { direction, previousStep } = useStepTransition(screenRef);

  return (
    <div ref={screenRef} className="flex h-dvh flex-col bg-white">
      <TopAppBar leading={<BackButton />} />
      <WizardProgress />

      {/* 단계마다 새로 그려야 앞 단계의 제출 상태와 스크롤이 넘어오지 않는다. */}
      <main
        className={cn(
          'relative min-h-0 flex-1 overflow-x-clip',
          previousStep && 'pointer-events-none'
        )}
      >
        {/* 스와이프가 끝나면 이 층이 그대로 현재 단계가 된다. key가 같아 다시 만들지 않는다. */}
        {previousStep && <StepLayer key={previousStep} step={previousStep} isPreview />}
        {isAllowed && step !== null && <StepLayer key={step} step={step} direction={direction} />}
      </main>
    </div>
  );
}

interface StepLayerProps {
  step: StepKey;
  direction?: StepDirection | null;
  /** 스와이프하는 동안 왼쪽에 붙어 따라오는 이전 단계인가. 보이기만 하고 누를 수 없다. */
  isPreview?: boolean;
}

function StepLayer({
  step,
  direction = null,
  isPreview = false,
}: StepLayerProps): React.JSX.Element {
  const screen = useStackScreen();
  // 따라오는 단계는 맨 위 화면이 아니다. 알리지 않으면 사라지면서 토스트 높이까지 지운다.
  const layerScreen = React.useMemo(
    () => ({ ...screen, isActive: screen.isActive && !isPreview }),
    [screen, isPreview]
  );

  return (
    <div
      data-step-layer={isPreview ? 'previous' : 'current'}
      inert={isPreview}
      // 첫 프레임부터 화면 밖에 있어야 한다. 그 뒤는 useEdgeSwipeBack이 움직인다.
      style={isPreview ? { transform: 'translateX(-100%)' } : undefined}
      className={cn(
        'h-full',
        isPreview && 'absolute inset-0',
        direction && STEP_ENTER_CLASS[direction]
      )}
    >
      <StackScreenProvider value={layerScreen}>
        <WizardStep step={step} />
      </StackScreenProvider>
    </div>
  );
}

function WizardStep({ step }: { step: StepKey }): React.JSX.Element {
  const router = useAppRouter();
  // 다음 단계가 있으면 이동하고, 마지막 단계면 제출한다.
  const { advance, isSubmitting } = useStepAdvance(step);

  switch (step) {
    case 'basic':
      return <BasicStep onNext={advance} />;
    case 'time-range':
      return <TimeRangeStep onNext={advance} />;
    // 🚧 1차 출시에서 임시 비활성화. `getSteps`의 흐름에서 빠져 있어 가드가 먼저 막는다.
    case 'deadline':
      return <DeadlineStep onNext={advance} />;
    case 'cover':
      return <CoverStep onNext={advance} />;
    case 'created':
      // 배경과 버튼이 다른 단계와 달라 화면을 통째로 움직인다.
      return (
        <div data-slot="step-content" className="h-full">
          <CreatedStep onNext={advance} />
        </div>
      );
    case 'schedule-dates':
      return <ScheduleDatesStep onNext={advance} isSubmitting={isSubmitting} />;
    case 'schedule-times':
      return <ScheduleTimesStep onNext={advance} isSubmitting={isSubmitting} />;
    case 'departure':
      return (
        <DepartureStep
          onSearch={() => router.push(DEPARTURE_SEARCH_PATH)}
          onNext={advance}
          isSubmitting={isSubmitting}
        />
      );
  }
}
