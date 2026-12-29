'use client';

import { useAppSearchParams } from '@/shared/lib/navigation';

import { stepFromPathSegment, type StepKey } from './step-config';

/**
 * 위저드가 지금 보여줄 단계. 단계가 아닌 주소면 `null`.
 *
 * 위저드는 스택 화면 하나고 단계는 그 화면의 params로 들어온다. 주소는 화면이 바뀌는 순간 먼저
 * 바뀌므로 읽지 않는다.
 */
export function useWizardStep(): StepKey | null {
  const params = useAppSearchParams();
  const segments = [params.get('step'), params.get('substep')].filter(Boolean);

  return stepFromPathSegment(segments.join('/'));
}
