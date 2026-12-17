# Issue #322: [feat] 약속 정보 수정

> 상태: 시그니처·시나리오 승인 2026-12-17. 시안 `108:6347`. API `PATCH /api/meetings/{meetingId}`.

## 시그니처 (제안)

```typescript
// shared/api/update-meeting.ts — 생성 함수는 request 파트를 문자열로 보내 서버가 읽지 못한다(create-meeting.ts와 같은 이유)
function buildUpdateMeetingFormData(
  request: UpdateMeetingRequest,
  coverImage?: string | null
): FormData;
function updateMeetingInfo(
  meetingId: number,
  request: UpdateMeetingRequest,
  coverImage?: string | null
): Promise<void>;

// entities/meeting — 약속 만들기와 수정이 같이 쓴다
const MEETING_NAME_MAX = 15,
  MEETING_DESCRIPTION_MAX = 50,
  MIN_PARTICIPANTS = 2,
  MAX_PARTICIPANTS = 20;
interface MeetingDetail {
  meetingId: number; /* 기존 필드 */
}
function CoverImageField(props: {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
}): React.JSX.Element;
function ParticipantCountField(props: {
  value: number | null;
  onChange: (count: number) => void;
  min?: number;
  disabled?: boolean;
}): React.JSX.Element;

// features/meeting-update
interface MeetingInfoForm {
  name: string;
  description: string;
  maxParticipants: number;
  coverImage: string | null;
}
function toUpdateMeetingRequest(
  saved: MeetingInfoForm,
  edited: MeetingInfoForm
): UpdateMeetingRequest | null; // 바뀐 것이 없으면 null
function canEditMeetingInfo(meeting: Pick<MeetingDetail, 'isConfirmed'>): boolean;
function canEditCapacity(meeting: Pick<MeetingDetail, 'isConfirmed'>): boolean;
function useUpdateMeetingInfo(params: {
  meetingId: number;
  inviteCode: string;
  onSaved: () => void;
}): {
  save: (saved: MeetingInfoForm, edited: MeetingInfoForm) => Promise<void>;
  isSaving: boolean;
};
function DiscardChangesDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDiscard: () => void;
}): React.JSX.Element;

// _pages/meeting-edit-info — 라우트 /meetings/edit/info?code=
function EditMeetingInfoPage(): React.JSX.Element;
```

## 정한 것

- 바뀐 값만 보낸다. 인원은 그대로여도 보내면 잠긴 약속에서 거절될 수 있다.
- 최종 확정된 약속은 정보 수정을 모두 막는다 (2026-12-17, 임시 정책). 메뉴에서 감추고 주소로 들어오면 현황으로 보낸다. 나중에 열려면 `canEditMeetingInfo`만 고친다. 그때도 인원은 `canEditCapacity`가 잠그며, 이유 문구는 디자이너 확인이 필요하다.
- 정원이 찼어도 최종 확정 전이면 인원을 바꿀 수 있다 (2026-12-17 기획 확인).
- ⚠️ 서버 수정 대기: 지금 서버는 고른 인원이 차면(예: 2/2명) 인원 변경을 409로 거절한다 (2026-12-17 실제 확인). 서버가 바뀌기 전까지는 저장할 때 안내가 뜬다.
- 인원 선택의 최솟값은 2명과 현재 참여 인원 중 큰 값이다.
- 설명은 만들기와 같은 50자다. 서버는 100자까지 받는다.
- 커버사진의 X를 누르면 사진이 없는 상태가 된다. 저장된 사진이 있었으면 DELETE, 새 사진이면 REPLACE, 그대로면 KEEP이다.
- `사진 추가` 버튼은 만들기와 같은 80px이다. 시안의 56px은 같은 컴포넌트가 0.7배로 줄어든 값(글자 8.4px)이라 따르지 않는다.
- 미리보기는 자른 비율(5:3) 그대로 보여 준다. 시안 높이 128px은 자른 사진의 위아래를 다시 잘라낸다.
- 메뉴는 바텀시트를 유지하고 `약속 정보 수정`을 더한다. `약속 삭제`는 시안대로 `약속 삭제하기`(빨간 글자)로 바꾼다. 시안의 `링크 공유하기`는 실제 동작이 복사라 `링크 복사하기`를 유지한다.
- 입력칸 이름은 용어 변경에 맞춰 `약속 이름`, `약속 설명`으로 쓴다. 시안은 아직 `모임`이다.
- 만들기 커버사진 안내는 `커버사진은 나중에도 설정할 수 있어요`로 바꾼다.
- 주최자가 아닌 사람이 주소로 들어오면 현황으로 보낸다.
- ⚠️ 시안에 없는 문구: `약속 정보를 수정하지 못했어요. 잠시 후 다시 시도해주세요`, `지금은 참여 인원을 변경할 수 없어요`

## 테스트 시나리오

### 정상

- [ ] [정상] MeetingOverviewTopBar — 주최자가 메뉴에서 `약속 정보 수정`을 누르면 `/meetings/edit/info?code=`로 이동한다
- [ ] [정상] EditMeetingInfoPage — 저장된 이름·설명·인원·커버사진이 채워져 있고 `저장`이 비활성이다
- [ ] [정상] EditMeetingInfoPage — 이름만 바꿔 저장하면 이름과 KEEP만 보내고 `약속 정보가 수정되었어요`를 띄우며 현황으로 돌아간다
- [ ] [정상] EditMeetingInfoPage — 참여 인원을 골라 저장하면 그 인원을 보낸다
- [ ] [정상] toUpdateMeetingRequest — 새 커버사진이면 REPLACE, 지웠으면 DELETE다
- [ ] [정상] buildUpdateMeetingFormData — request는 application/json 파트이고 REPLACE일 때만 coverImage 파트가 있다
- [ ] [정상] useUpdateMeetingInfo — 저장하면 현황·초대·홈 목록을 다시 읽는다
- [ ] [정상] CoverStep — 안내가 `커버사진은 나중에도 설정할 수 있어요`다

### 경계

- [ ] [경계] EditMeetingInfoPage — 바꿨다가 원래 값으로 되돌리면 `저장`이 다시 비활성이 된다
- [ ] [경계] EditMeetingInfoPage — 이름이 공백뿐이거나 16자면 저장할 수 없다
- [ ] [경계] EditMeetingInfoPage — 설명은 50자까지만 입력된다
- [ ] [경계] toUpdateMeetingRequest — 설명을 비우면 null을 보낸다
- [ ] [경계] canEditCapacity — 최종 확정됐으면 false, 확정 전이면 true다
- [ ] [경계] EditMeetingInfoPage — 정원이 찼어도 확정 전이면 현재 참여 인원부터 고를 수 있다
- [ ] [경계] canEditMeetingInfo — 최종 확정됐으면 false, 확정 전이면 true다
- [ ] [경계] MeetingOverviewTopBar — 최종 확정된 약속이면 주최자 메뉴에 `약속 정보 수정`이 없다
- [ ] [경계] ParticipantCountField — 현재 4명이면 4명보다 적은 수가 목록에 없다
- [ ] [경계] EditMeetingInfoPage — 저장 중 두 번 눌러도 한 번만 보낸다
- [ ] [경계] EditMeetingInfoPage — 바꾼 것이 없으면 뒤로가기가 바로 현황으로 간다
- [ ] [경계] EditMeetingInfoPage — 바꾼 것이 있으면 `수정을 그만둘까요?`가 뜨고, `계속 수정`은 입력을 유지하고 `나가기`는 현황으로 간다
- [ ] [경계] EditMeetingInfoPage — 앱 뒤로가기도 같은 확인을 띄운다

### 예외

- [ ] [예외] EditMeetingInfoPage — 저장이 500이면 안내하고 입력한 내용이 남는다
- [ ] [예외] EditMeetingInfoPage — 고른 인원보다 참여자가 많아졌으면(409) 안내하고 인원을 저장된 값으로 되돌린다
- [ ] [예외] EditMeetingInfoPage — 최종 확정된 약속이면 현황으로 보낸다
- [ ] [예외] EditMeetingInfoPage — 조회에 실패하면 `약속 정보를 불러오지 못했어요`를 보여 준다
- [ ] [예외] EditMeetingInfoPage — 주최자가 아니면 현황으로 보낸다
- [ ] [예외] MeetingOverviewTopBar — 참여자와 게스트 메뉴에는 `약속 정보 수정`이 없다
