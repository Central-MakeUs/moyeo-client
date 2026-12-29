'use client';

import { Progress } from '@/shared/ui';

import { getSteps, progressPercent } from '../model/step-config';
import { useStepFlow } from '../model/use-step-flow';
import { useWizardStep } from '../model/use-wizard-step';

export function WizardProgress() {
  const flow = useStepFlow();

  const step = useWizardStep();

  if (!step || step === 'created') return null;

  if (getSteps(flow).length === 0) return null;

  return <Progress value={progressPercent(step, flow)} />;
}
