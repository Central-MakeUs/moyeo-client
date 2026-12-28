'use client';

import { useEffect } from 'react';

import { useAppRouter, useStackScreen } from '@/shared/lib/navigation';

import { useCreateMeetingDraft } from './create-meeting-draft';
import { getSteps, isStepComplete, resolveEntryPath, type StepKey } from './step-config';

/**
 * step 진입 허용 여부. 선행 스텝이 모두 완성돼야 true. 스텝이 아닌 주소(null)면 false.
 *
 * 진입할 수 없으면 `resolveEntryPath`가 계산한 곳으로 replace 한다.
 * 위저드가 맨 위 화면일 때만 보낸다. 모임을 만들고 나가면 초안이 비워지는데, 밀려나는 위저드가
 * 그걸 보고 홈으로 보내면 초대 화면으로 가던 이동을 덮어쓴다.
 * 판단 규칙 자체는 `resolveEntryPath` 한 곳에만 둔다.
 */
export function useStepGuard(step: StepKey | null): boolean {
  const router = useAppRouter();
  const { isActive } = useStackScreen();
  const draft = useCreateMeetingDraft();

  const steps = getSteps(draft);
  const index = step === null ? -1 : steps.indexOf(step);

  // step이 현재 planningType의 스텝 흐름에 없으면(예: PLACE_ONLY/null에서 time-range) 진입 불가.
  const allowed =
    index === -1
      ? false
      : index === 0
        ? true
        : steps.slice(0, index).every((s) => isStepComplete(s, draft));

  const entryPath = resolveEntryPath(draft);

  useEffect(() => {
    if (isActive && !allowed) router.replace(entryPath);
  }, [isActive, allowed, entryPath, router]);

  return allowed;
}
