import type { UpdateMeetingRequest } from '@/shared/api';

import type { MeetingInfoForm } from './meeting-info-form';

function toCoverAction(
  saved: string | null,
  edited: string | null
): NonNullable<UpdateMeetingRequest['coverAction']> {
  if (edited === saved) {
    return 'KEEP';
  }
  return edited === null ? 'DELETE' : 'REPLACE';
}

/**
 * 바뀐 항목만 담은 수정 요청을 만든다. 바뀐 것이 없으면 `null`이다.
 *
 * 인원은 그대로여도 담지 않는다. 최종 확정된 약속은 인원이 들어 있는 요청을
 * 서버가 통째로 거절해, 이름만 바꾸는 것도 실패한다.
 */
export function toUpdateMeetingRequest(
  saved: MeetingInfoForm,
  edited: MeetingInfoForm
): UpdateMeetingRequest | null {
  const changes: UpdateMeetingRequest = {};
  const name = edited.name.trim();
  const description = edited.description.trim();

  if (name !== saved.name.trim()) {
    changes.name = name;
  }
  if (description !== saved.description.trim()) {
    changes.description = description === '' ? null : description;
  }
  if (edited.maxParticipants !== saved.maxParticipants) {
    changes.maxParticipants = edited.maxParticipants;
  }

  const coverAction = toCoverAction(saved.coverImage, edited.coverImage);

  if (Object.keys(changes).length === 0 && coverAction === 'KEEP') {
    return null;
  }
  return { ...changes, coverAction };
}
