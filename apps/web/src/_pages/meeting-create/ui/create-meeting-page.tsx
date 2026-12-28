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
  useWizardStep,
  WizardProgress,
  type StepKey,
} from '@/features/meeting/create-meeting';
import { useAppRouter, usePreventSwipeBack } from '@/shared/lib/navigation';
import { TopAppBar } from '@/shared/ui';

import { CreatedStep } from './created-step';

const DEPARTURE_SEARCH_PATH = '/meetings/new/departure/search';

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
  // 스와이프는 이전 단계가 아니라 위저드 전체를 닫는다. 입력을 잃지 않게 막는다.
  usePreventSwipeBack(true);

  return (
    <div className="flex h-dvh flex-col bg-white">
      <TopAppBar leading={<BackButton />} />
      <WizardProgress />

      {/* 단계마다 새로 그려야 앞 단계의 제출 상태와 스크롤이 넘어오지 않는다. */}
      <main className="min-h-0 flex-1">
        {isAllowed && step !== null && <WizardStep key={step} step={step} />}
      </main>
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
      return <CreatedStep onNext={advance} />;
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
