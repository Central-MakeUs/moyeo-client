import type { MeetingDetail } from '@/entities/meeting';

/**
 * 약속 정보를 수정할 수 있는지. 메뉴 노출과 수정 화면 진입이 모두 이 판단을 따른다.
 *
 * 최종 확정된 약속을 막은 것은 임시 정책이다. 확정 뒤에도 열기로 정해지면 여기서 확정 조건을 뺀다.
 * 그때도 참여 인원은 `canEditCapacity`가 따로 잠근다.
 */
export function canEditMeetingInfo({ isConfirmed }: Pick<MeetingDetail, 'isConfirmed'>): boolean {
  return !isConfirmed;
}
