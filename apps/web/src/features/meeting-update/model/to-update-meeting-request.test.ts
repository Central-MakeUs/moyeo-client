import { describe, expect, it } from 'vitest';

import type { MeetingInfoForm } from './meeting-info-form';
import { toUpdateMeetingRequest } from './to-update-meeting-request';

const SAVED: MeetingInfoForm = {
  name: '데모데이에 모여',
  description: '부산 BEXCO에서 열리는 데모데이',
  maxParticipants: 5,
  coverImage: '/api/meetings/7/cover-image',
};

describe('toUpdateMeetingRequest', () => {
  it('바뀐 것이 없으면 null이다', () => {
    expect(toUpdateMeetingRequest(SAVED, { ...SAVED })).toBeNull();
  });

  it('이름만 바꾸면 이름과 KEEP만 담는다', () => {
    expect(toUpdateMeetingRequest(SAVED, { ...SAVED, name: '데모데이에 모여요' })).toEqual({
      name: '데모데이에 모여요',
      coverAction: 'KEEP',
    });
  });

  it('인원만 바꾸면 인원과 KEEP만 담는다', () => {
    expect(toUpdateMeetingRequest(SAVED, { ...SAVED, maxParticipants: 6 })).toEqual({
      maxParticipants: 6,
      coverAction: 'KEEP',
    });
  });

  it('설명을 비우면 null을 담는다', () => {
    expect(toUpdateMeetingRequest(SAVED, { ...SAVED, description: '' })).toEqual({
      description: null,
      coverAction: 'KEEP',
    });
  });

  it('새 커버사진이면 REPLACE다', () => {
    const edited = { ...SAVED, coverImage: 'data:image/jpeg;base64,AAAA' };

    expect(toUpdateMeetingRequest(SAVED, edited)).toEqual({ coverAction: 'REPLACE' });
  });

  it('커버사진을 지웠으면 DELETE다', () => {
    expect(toUpdateMeetingRequest(SAVED, { ...SAVED, coverImage: null })).toEqual({
      coverAction: 'DELETE',
    });
  });

  it('이름 앞뒤 공백만 다르면 바뀌지 않은 것으로 본다', () => {
    expect(toUpdateMeetingRequest(SAVED, { ...SAVED, name: ' 데모데이에 모여 ' })).toBeNull();
  });
});
