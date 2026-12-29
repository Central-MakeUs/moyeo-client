'use client';

import {
  MEETING_DESCRIPTION_MAX,
  MEETING_NAME_MAX,
  ParticipantCountField,
} from '@/entities/meeting';
import { Button, CTASection, InputField, TextareaField } from '@/shared/ui';
import { PageHeader } from '@/shared/ui/page-header';

import { useCreateMeetingDraft } from '../model/create-meeting-draft';
import { isStepComplete } from '../model/step-config';
import { WizardStepLayout } from './wizard-step-layout';

export interface BasicStepProps {
  onNext: () => void;
}

export function BasicStep({ onNext }: BasicStepProps) {
  const draft = useCreateMeetingDraft();
  const { name, description, maxParticipants } = draft;

  /** Setter 함수 */
  const setName = useCreateMeetingDraft((s) => s.setName);
  const setDescription = useCreateMeetingDraft((s) => s.setDescription);
  const setMaxParticipants = useCreateMeetingDraft((s) => s.setMaxParticipants);

  const canGoNext = isStepComplete('basic', draft);

  // 글자 수 에러 처리 (input.md §2-1). 소프트 캡: 초과 입력 시 에러 노출.
  const nameError =
    name.length > MEETING_NAME_MAX
      ? `최대 ${MEETING_NAME_MAX}자까지 입력할 수 있어요`
      : name.length > 0 && name.trim().length === 0
        ? '약속 이름을 입력해주세요'
        : undefined;
  const descriptionError =
    description.length > MEETING_DESCRIPTION_MAX
      ? `최대 ${MEETING_DESCRIPTION_MAX}자까지 입력할 수 있어요`
      : undefined;

  return (
    <WizardStepLayout
      header={
        <PageHeader title="약속을 만들어볼까요?" description="약속의 기본 정보를 입력해주세요" />
      }
      footer={
        <CTASection
          primaryAction={
            <Button fullWidth disabled={!canGoNext} onClick={onNext}>
              다음
            </Button>
          }
        />
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-bold-14 text-neutral-700">기본 정보</p>

        <InputField
          label="약속 이름"
          placeholder="약속 이름을 입력해주세요"
          value={name}
          onChange={(e) => setName(e.target.value)}
          errorMessage={nameError}
        />

        <TextareaField
          className="h-[92px]"
          label="약속 설명"
          hint="(선택)"
          placeholder="어떤 약속인지 설명해주세요"
          characterCountVisibility="auto"
          maxLength={MEETING_DESCRIPTION_MAX}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
          }}
          errorMessage={descriptionError}
        />

        <ParticipantCountField value={maxParticipants} onChange={setMaxParticipants} />
      </div>
    </WizardStepLayout>
  );
}
