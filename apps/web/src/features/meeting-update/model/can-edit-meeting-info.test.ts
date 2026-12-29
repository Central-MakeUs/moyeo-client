import { describe, expect, it } from 'vitest';

import { canEditMeetingInfo } from './can-edit-meeting-info';

describe('canEditMeetingInfo', () => {
  it('최종 확정 전이면 true다', () => {
    expect(canEditMeetingInfo({ isConfirmed: false })).toBe(true);
  });

  it('최종 확정됐으면 false다', () => {
    expect(canEditMeetingInfo({ isConfirmed: true })).toBe(false);
  });
});
