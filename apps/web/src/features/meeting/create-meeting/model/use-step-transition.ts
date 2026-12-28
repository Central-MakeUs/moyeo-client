'use client';

import { useState, type RefObject } from 'react';

import { useAppRouter, useEdgeSwipeBack } from '@/shared/lib/navigation';
import { useSubmissionLock } from '@/shared/lib/submission-lock';

import { getSteps, prevStep, stepToPath, type StepKey } from './step-config';
import { useStepFlow } from './use-step-flow';
import { useWizardStep } from './use-wizard-step';

/** 진행 바 아래 전체. 하단 버튼이 단계마다 달라 버튼까지 함께 움직인다. */
const CURRENT_LAYER_SELECTOR = '[data-step-layer="current"]';
const PREVIOUS_LAYER_SELECTOR = '[data-step-layer="previous"]';

export type StepDirection = 'forward' | 'backward';

export interface StepTransition {
  /** 새 단계의 내용이 들어올 방향. 처음 열었거나 스와이프로 왔으면 `null`(움직이지 않는다). */
  direction: StepDirection | null;
  /** 스와이프하는 동안 왼쪽에 붙여 그릴 이전 단계. 아닐 때는 `null`. */
  previousStep: StepKey | null;
}

/**
 * 단계 사이의 전환. 왼쪽 끝 스와이프로 이전 단계에 가는 것까지 맡는다.
 *
 * 첫 단계와 제출 중에는 스와이프가 움직이지 않는다. 첫 단계에서 나가면 입력이 지워지므로
 * 버튼으로만 나간다.
 */
export function useStepTransition(screenRef: RefObject<HTMLElement | null>): StepTransition {
  const router = useAppRouter();
  const step = useWizardStep();
  const flow = useStepFlow();
  const isSubmitting = useSubmissionLock((state) => state.isSubmitting);
  const previous = step === null ? null : prevStep(step, flow);

  const [shown, setShown] = useState({
    step,
    direction: null as StepDirection | null,
    isSwiping: false,
  });
  let current = shown;
  if (step !== shown.step) {
    // 스와이프로 왔으면 이미 옆에 보이던 화면이라 다시 들어오는 효과를 주지 않는다.
    const direction = shown.isSwiping ? null : toDirection(shown.step, step, getSteps(flow));
    current = { step, direction, isSwiping: false };
    setShown(current);
  }

  useEdgeSwipeBack({
    screenRef,
    contentSelector: CURRENT_LAYER_SELECTOR,
    previousSelector: PREVIOUS_LAYER_SELECTOR,
    onSwipeStart: () => setShown((state) => ({ ...state, isSwiping: true })),
    onSwipeCancel: () => setShown((state) => ({ ...state, isSwiping: false })),
    onSwipeBack:
      previous !== null && !isSubmitting ? () => router.replace(stepToPath(previous)) : null,
  });

  return { direction: current.direction, previousStep: current.isSwiping ? previous : null };
}

/** 누른 버튼이 아니라 단계 순서로 정한다. 브라우저 뒤로가기로 와도 방향이 맞는다. */
function toDirection(
  from: StepKey | null,
  to: StepKey | null,
  steps: readonly StepKey[]
): StepDirection | null {
  if (from === null || to === null) {
    return null;
  }
  return steps.indexOf(to) > steps.indexOf(from) ? 'forward' : 'backward';
}
