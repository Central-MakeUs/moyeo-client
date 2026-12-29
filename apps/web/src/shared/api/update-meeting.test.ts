import { describe, expect, it } from 'vitest';

import { buildUpdateMeetingFormData } from './update-meeting';

const DATA_URL = 'data:image/jpeg;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

describe('buildUpdateMeetingFormData', () => {
  it('request를 application/json 파트로 담고, 사진을 바꾸지 않으면 coverImage 파트를 뺀다', async () => {
    const request = { name: '데모데이에 모여요', coverAction: 'KEEP' as const };

    const formData = buildUpdateMeetingFormData(request);

    // jsdom Blob은 realm이 달라 instanceof를 쓰지 않는다.
    const part = formData.get('request');
    if (part === null || typeof part === 'string') throw new Error('request 파트가 Blob이 아니다');
    expect(part.type).toBe('application/json');
    expect(JSON.parse(await part.text())).toEqual(request);
    expect(formData.get('coverImage')).toBeNull();
  });

  it('REPLACE면 사진을 파일 파트로 담는다', () => {
    const formData = buildUpdateMeetingFormData({ coverAction: 'REPLACE' }, DATA_URL);

    const part = formData.get('coverImage');
    if (part === null || typeof part === 'string') throw new Error('파일 파트가 아니다');
    expect(part.type).toBe('image/jpeg');
    expect(part.size).toBeGreaterThan(0);
  });

  it('DELETE면 사진을 넘겨도 파일 파트를 담지 않는다', () => {
    const formData = buildUpdateMeetingFormData({ coverAction: 'DELETE' }, DATA_URL);

    expect(formData.get('coverImage')).toBeNull();
  });
});
