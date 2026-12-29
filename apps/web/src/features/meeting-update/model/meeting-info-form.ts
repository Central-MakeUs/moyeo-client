export interface MeetingInfoForm {
  name: string;
  description: string;
  maxParticipants: number;
  /** 저장된 사진의 주소이거나 방금 고른 data URL. 없으면 null. */
  coverImage: string | null;
}
