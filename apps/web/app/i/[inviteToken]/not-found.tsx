import { BackButton, NotFoundSection, TopAppBar } from '@/shared/ui';
import { ScreenLayout } from '@/shared/ui/layouts';

export default function InvitationNotFound(): React.JSX.Element {
  return (
    <ScreenLayout
      contentClassName="items-center justify-center"
      topBar={<TopAppBar leading={<BackButton href="/home" />} />}
    >
      <div className="-translate-y-[22px]">
        <NotFoundSection
          message="유효하지 않거나 만료된 초대장이에요"
          actionLabel="홈으로 가기"
          href="/"
        />
      </div>
    </ScreenLayout>
  );
}
