'use client';

import * as React from 'react';

import {
  CoverImageField,
  MEETING_DESCRIPTION_MAX,
  MEETING_NAME_MAX,
  MIN_PARTICIPANTS,
  ParticipantCountField,
  useMeetingDetailQuery,
  type MeetingDetail,
} from '@/entities/meeting';
import {
  canEditCapacity,
  canEditMeetingInfo,
  DiscardChangesDialog,
  toUpdateMeetingRequest,
  useUpdateMeetingInfo,
  type MeetingInfoForm,
} from '@/features/meeting-update';
import { useMeetingViewerRole } from '@/widgets/meeting-overview-top-bar';
import {
  useAppRouter,
  useAppSearchParams,
  usePreventSwipeBack,
  useStackScreen,
} from '@/shared/lib/navigation';
import { useBackHandler } from '@/shared/lib/back-handler';
import { Button, CTASection, InputField, TextareaField } from '@/shared/ui';
import { IconButton } from '@/shared/ui/icon-button';
import { ScreenLayout } from '@/shared/ui/layouts';
import { TopAppBar } from '@/shared/ui/top-app-bar';

import { EditMeetingInfoSkeleton } from './edit-meeting-info-skeleton';

const INVITE_CODE_PARAM = 'code';

/** 약속 정보 수정(VIEW-02). 주최자가 이름·설명·참여 인원·커버사진을 고친다. */
export function EditMeetingInfoPage(): React.JSX.Element {
  // useSearchParams를 쓰므로 Suspense 경계가 필요하다.
  return (
    <React.Suspense fallback={null}>
      <EditMeetingInfoContent />
    </React.Suspense>
  );
}

function EditMeetingInfoContent(): React.JSX.Element {
  const router = useAppRouter();
  const inviteCode = useAppSearchParams().get(INVITE_CODE_PARAM) ?? '';
  const role = useMeetingViewerRole(inviteCode);
  // 그사이 확정됐거나 참여 인원이 늘었을 수 있어 캐시가 있어도 다시 읽는다.
  const { data: meeting, isLoading } = useMeetingDetailQuery(inviteCode, { fresh: true });

  const overviewPath = `/meetings?code=${inviteCode}`;
  const isNotHost = role !== null && role !== 'host';
  const isLocked = meeting !== undefined && !canEditMeetingInfo(meeting);
  // 닫히는 동안에도 살아 있어, 그때 다시 보내면 이미 돌아가는 이동과 겹친다. 보일 때만 막는다.
  const { isActive } = useStackScreen();
  const shouldLeave = isActive && (isNotHost || isLocked);

  React.useEffect(() => {
    if (shouldLeave) {
      router.replace(overviewPath);
    }
  }, [shouldLeave, overviewPath, router]);

  // 현황에서 눌러 들어오므로 되감는다. 주소로 곧장 들어와 되감을 곳이 없으면 현황을 새로 연다.
  const close = () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.replace(overviewPath);
  };

  if (!isLoading && !meeting) {
    return (
      <EditMeetingInfoLayout onBack={close}>
        <p className="pt-8 text-center text-medium-14 text-neutral-400">
          약속 정보를 불러오지 못했어요
        </p>
      </EditMeetingInfoLayout>
    );
  }

  if (!meeting || role !== 'host' || isLocked) {
    return (
      <EditMeetingInfoLayout onBack={close}>
        <EditMeetingInfoSkeleton />
      </EditMeetingInfoLayout>
    );
  }

  return <MeetingInfoEditor meeting={meeting} inviteCode={inviteCode} onClose={close} />;
}

interface MeetingInfoEditorProps {
  meeting: MeetingDetail;
  inviteCode: string;
  onClose: () => void;
}

function MeetingInfoEditor({
  meeting,
  inviteCode,
  onClose,
}: MeetingInfoEditorProps): React.JSX.Element {
  /** 손댄 항목만 담는다. 나머지는 다시 읽은 서버 값을 그대로 따라간다. */
  const [edits, setEdits] = React.useState<Partial<MeetingInfoForm>>({});
  const [isDiscardOpen, setDiscardOpen] = React.useState(false);
  const { save, isSaving } = useUpdateMeetingInfo({
    meetingId: meeting.meetingId,
    inviteCode,
    onSaved: onClose,
  });

  const saved: MeetingInfoForm = {
    name: meeting.name,
    description: meeting.description ?? '',
    maxParticipants: meeting.capacity,
    coverImage: meeting.coverImageUrl ?? null,
  };
  const isCapacityEditable = canEditCapacity(meeting);
  const minParticipants = Math.max(MIN_PARTICIPANTS, meeting.joinedCount);

  // 고른 뒤에 최종 확정되거나 사람이 더 들어와 쓸 수 없게 된 인원은 저장된 값으로 되돌린다.
  const isPickedCountValid =
    isCapacityEditable && (edits.maxParticipants ?? saved.maxParticipants) >= minParticipants;
  const form: MeetingInfoForm = {
    ...saved,
    ...edits,
    maxParticipants: isPickedCountValid
      ? (edits.maxParticipants ?? saved.maxParticipants)
      : saved.maxParticipants,
  };

  const isDirty = toUpdateMeetingRequest(saved, form) !== null;
  const nameError = toNameError(form.name);

  const edit = (changes: Partial<MeetingInfoForm>) =>
    setEdits((current) => ({ ...current, ...changes }));

  const handleBack = () => {
    if (isDirty) {
      setDiscardOpen(true);
      return;
    }
    onClose();
  };

  useBackHandler(() => {
    setDiscardOpen(true);
    return true;
  }, isDirty);
  // 스와이프는 확인 없이 화면을 닫아 입력한 내용을 잃는다. 바꾼 것이 있으면 막는다.
  usePreventSwipeBack(isDirty);

  return (
    <EditMeetingInfoLayout
      onBack={handleBack}
      footer={
        <CTASection
          primaryAction={
            <Button
              fullWidth
              disabled={!isDirty || nameError !== undefined}
              isLoading={isSaving}
              onClick={() => void save(saved, form)}
            >
              저장
            </Button>
          }
        />
      }
    >
      <section className="flex flex-col gap-4">
        <h2 className="px-1 text-bold-14 text-neutral-700">기본 정보</h2>

        <InputField
          label="약속 이름"
          placeholder="약속 이름을 입력해주세요"
          value={form.name}
          onChange={(event) => edit({ name: event.target.value })}
          errorMessage={nameError}
        />

        <TextareaField
          className="h-[92px]"
          label="약속 설명"
          hint="(선택)"
          placeholder="어떤 약속인지 설명해주세요"
          characterCountVisibility="auto"
          maxLength={MEETING_DESCRIPTION_MAX}
          value={form.description}
          onChange={(event) => edit({ description: event.target.value })}
        />

        <ParticipantCountField
          value={form.maxParticipants}
          onChange={(maxParticipants) => edit({ maxParticipants })}
          min={minParticipants}
          disabled={!isCapacityEditable}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="px-1 text-bold-14 text-neutral-700">커버사진</h2>

        <CoverImageField value={form.coverImage} onChange={(coverImage) => edit({ coverImage })} />

        {form.coverImage !== null && (
          // 방금 자른 범위가 그대로 보이도록 자르기와 같은 비율로 그린다.
          // 새로 고른 사진은 data URL이라 next/image의 최적화 대상이 아니다.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={form.coverImage}
            alt="커버사진 미리보기"
            className="aspect-[5/3] w-full rounded-12 object-cover"
          />
        )}
      </section>

      <DiscardChangesDialog
        open={isDiscardOpen}
        onOpenChange={setDiscardOpen}
        onDiscard={onClose}
      />
    </EditMeetingInfoLayout>
  );
}

function toNameError(name: string): string | undefined {
  if (name.trim().length === 0) {
    return '약속 이름을 입력해주세요';
  }
  if (name.trim().length > MEETING_NAME_MAX) {
    return `최대 ${MEETING_NAME_MAX}자까지 입력할 수 있어요`;
  }
  return undefined;
}

interface EditMeetingInfoLayoutProps {
  onBack: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** 본문만 스크롤하고 저장 버튼은 화면 아래에 남는다. */
function EditMeetingInfoLayout({
  onBack,
  footer,
  children,
}: EditMeetingInfoLayoutProps): React.JSX.Element {
  return (
    <ScreenLayout
      className="bg-white"
      contentClassName="gap-7 px-5 pt-4.5 pb-5"
      topBar={
        <TopAppBar
          leading={<IconButton icon="chevron-left" aria-label="뒤로가기" onClick={onBack} />}
        />
      }
      footer={footer}
    >
      {children}
    </ScreenLayout>
  );
}
