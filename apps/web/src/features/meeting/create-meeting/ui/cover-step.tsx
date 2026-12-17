'use client';

import { CoverImageField, MeetingCardView } from '@/entities/meeting';
import { Button, CTASection } from '@/shared/ui';
import { PageHeader } from '@/shared/ui/page-header';

import { useCreateMeetingDraft } from '../model/create-meeting-draft';
import { WizardStepLayout } from './wizard-step-layout';

/** 모임 이름을 아직 안 채운 상태로 되돌아온 경우에 카드가 비어 보이지 않도록 쓰는 값. */
const UNTITLED_MEETING_NAME = '약속 이름';

export interface CoverStepProps {
  onNext: () => void;
}

/**
 * 커버사진 등록(CRT-05).
 *
 * 사진은 선택 입력이라 다음 버튼은 항상 활성이고, 이 화면에서는 서버로 아무것도 보내지 않는다.
 * 고른 사진은 초안에만 담아 두었다가 위저드 마지막 스텝의 생성 요청에 함께 실린다(F03).
 */
export function CoverStep({ onNext }: CoverStepProps) {
  const name = useCreateMeetingDraft((state) => state.name);
  const coverImage = useCreateMeetingDraft((state) => state.coverImage);
  const setCoverImage = useCreateMeetingDraft((state) => state.setCoverImage);

  return (
    <WizardStepLayout
      header={
        <PageHeader
          title={
            <>
              약속을 한 눈에 알아볼 수 있는
              <br />
              사진을 넣어볼까요?
            </>
          }
          description="커버사진은 약속이 생성되면 변경이 어려워요"
        />
      }
      footer={
        <CTASection
          primaryAction={
            <Button fullWidth onClick={onNext}>
              다음
            </Button>
          }
        />
      }
    >
      <div className="flex flex-col gap-4">
        <CoverImageField value={coverImage} onChange={setCoverImage} />

        {/* 아직 만들어지지 않은 모임이라 참여 인원은 넣지 않는다(카드가 알아서 그 영역을 뺀다). */}
        <MeetingCardView
          title={name.trim() === '' ? UNTITLED_MEETING_NAME : name}
          coverImageUrl={coverImage ?? undefined}
          coverClassName="h-[168px]"
        />
      </div>
    </WizardStepLayout>
  );
}
