'use client';

import { useCallback, useEffect, useRef } from 'react';

import { useBackHandler } from '@/shared/lib/back-handler';
import { useAppRouter } from '@/shared/lib/navigation';
import { useSubmissionLock } from '@/shared/lib/submission-lock';
import { IconButton } from '@/shared/ui/icon-button';

import { useCreateMeetingDraft } from '../model/create-meeting-draft';
import { prevStep, stepToPath } from '../model/step-config';
import { useStepFlow } from '../model/use-step-flow';
import { useWizardStep } from '../model/use-wizard-step';

/** 위저드를 벗어날 때 돌아갈 곳. HOME의 FAB에서 유형 Drawer를 다시 연다. */
const HOME_PATH = '/home';

/**
 * 위저드 공통 뒤로가기.
 *
 * 첫 스텝에서는 생성 draft를 비우고 HOME으로 나간다(crt-02.md CRT-02-F06).
 * `router.back()`을 쓰지 않는 이유는, 뒤로가기가 브라우저 방문 기록이 아니라
 * **스텝 순서**를 따라야 하기 때문이다. 이전 스텝을 지나왔으면 스택이 거기까지 되돌리고,
 * 새로고침해서 기록이 없으면 갈아끼운다(`toStackAction`).
 */
export function BackButton() {
  const router = useAppRouter();
  const step = useWizardStep();
  const flow = useStepFlow();
  const reset = useCreateMeetingDraft((s) => s.reset);
  const isSubmitting = useSubmissionLock((state) => state.isSubmitting);

  // 나가는 순간 비우면 밀려나는 위저드가 빈 화면으로 보인다. 화면이 사라질 때 비운다.
  const isLeavingRef = useRef(false);
  useEffect(
    () => () => {
      if (isLeavingRef.current) {
        reset();
      }
    },
    [reset]
  );

  const handleBack = useCallback(() => {
    const previous = step === null ? null : prevStep(step, flow);

    // 이전 스텝이 없다 = 위저드 종료. HOME으로 나간다.
    if (previous === null) {
      isLeavingRef.current = true;
      router.replace(HOME_PATH);
      return;
    }

    router.replace(stepToPath(previous));
  }, [flow, router, step]);

  // 네이티브 뒤로가기도 스텝 순서를 따라야 한다. 방문 기록에 맡기면 스텝을 오간 뒤에
  // 순서가 어긋나고, 위저드를 나갈 때 draft를 비우는 경로도 타지 않는다.
  //
  // 제출 중에는 뒤로가기를 처리한 것으로 보고 이동하지 않는다. false를 반환하면 다음
  // 핸들러나 기본 처리로 넘어가 모임이 만들어지는 중에 위저드를 벗어날 수 있다.
  useBackHandler(() => {
    if (isSubmitting) return true;

    handleBack();
    return true;
  });

  return (
    <IconButton
      icon="chevron-left"
      aria-label="뒤로가기"
      disabled={isSubmitting}
      onClick={handleBack}
    />
  );
}
