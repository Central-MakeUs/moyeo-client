import { Suspense } from 'react';

import { NicknameOnboardingForm } from '@/features/onboarding';
import { ScreenLayout } from '@/shared/ui/layouts';
import { TopAppBar } from '@/shared/ui/top-app-bar';

import { NicknameBackButton } from './nickname-back-button';

export function NicknamePage() {
  return (
    <ScreenLayout
      className="bg-white"
      contentClassName="gap-12"
      topBar={<TopAppBar leading={<NicknameBackButton />} />}
    >
      <div className="flex flex-col gap-1 px-5 pt-10">
        <h1 className="text-extrabold-22 text-neutral-900">기본 닉네임을 정해주세요</h1>
        <p className="text-bold-14 text-neutral-600">닉네임은 나중에 변경할 수 있어요</p>
      </div>
      <Suspense>
        <NicknameOnboardingForm />
      </Suspense>
    </ScreenLayout>
  );
}
