import { dataUrlToBlob } from '@/shared/lib/data-url';
import { COVER_IMAGE_FILE_NAME } from '@/shared/lib/normalize-cover-image';

import type { UpdateMeetingRequest } from './generated/schemas';

import { customInstance } from './axios-instance';

/**
 * 약속 수정 요청의 multipart 본문을 만든다.
 *
 * 생성 코드의 `updateMeeting`을 쓰지 않는 이유는 `create-meeting.ts`와 같다 — `request`를 문자열
 * 파트로 보내고 boundary 없는 Content-Type을 붙여 서버가 읽지 못한다. 생성 코드가 고쳐지면 함께 지운다.
 *
 * `coverImage`는 `coverAction`이 REPLACE일 때만 담는다. 다른 동작에 파일이 있으면 서버가 거절한다.
 */
export function buildUpdateMeetingFormData(
  request: UpdateMeetingRequest,
  coverImage?: string | null
): FormData {
  const formData = new FormData();

  formData.append('request', new Blob([JSON.stringify(request)], { type: 'application/json' }));

  if (request.coverAction === 'REPLACE' && coverImage) {
    formData.append('coverImage', dataUrlToBlob(coverImage), COVER_IMAGE_FILE_NAME);
  }

  return formData;
}

/** 약속 정보를 수정한다(multipart PATCH). 보내지 않은 항목은 그대로 유지된다. */
export function updateMeetingInfo(
  meetingId: number,
  request: UpdateMeetingRequest,
  coverImage?: string | null
): Promise<void> {
  return customInstance<void>({
    url: `/api/meetings/${meetingId}`,
    method: 'PATCH',
    data: buildUpdateMeetingFormData(request, coverImage),
  });
}
