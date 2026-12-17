import type { MeetingDetail } from '@/entities/meeting';

/** 참여 인원을 바꿀 수 있는지. 정원이 찼어도 최종 확정 전이면 바꿀 수 있다. */
export function canEditCapacity({ isConfirmed }: Pick<MeetingDetail, 'isConfirmed'>): boolean {
  return !isConfirmed;
}
