import type * as React from 'react';

import { Button, CTASection } from '@/shared/ui';
import { Icon } from '@/shared/ui/icon';
import { CompletionLayout } from '@/shared/ui/layouts';
import { PageHeader } from '@/shared/ui/page-header';

export interface CreatedStepProps {
  onNext: () => void;
}

/** 약속 정보 입력을 마쳤음을 알리고 내 정보 입력으로 잇는 안내(CRT-06). */
export function CreatedStep({ onNext }: CreatedStepProps): React.JSX.Element {
  return (
    <CompletionLayout
      verticalBias={0.2}
      className="bg-celebration"
      header={
        <PageHeader
          align="center"
          title="약속을 만들었어요!"
          description="내 정보를 입력하고 초대 링크를 만들어보세요"
        />
      }
      visual={<Icon name="confetti" className="size-[110px]" />}
      footer={
        <CTASection
          primaryAction={
            <Button fullWidth onClick={onNext}>
              내 정보 입력하기
            </Button>
          }
        />
      }
    />
  );
}
