import type { SavedPlaceCategory } from '@/entities/place';

export type SavedPlaceChip = 'HOME' | 'WORK' | 'OTHER';

/** 서버 `SavePlaceRequest.alias`의 최대 길이. */
export const MAX_SAVED_PLACE_ALIAS_LENGTH = 30;

export interface SavedPlaceLabel {
  alias: string;
  category: SavedPlaceCategory;
}

export interface SavedPlaceLabelInput {
  chip: SavedPlaceChip | null;
  /** chip === 'OTHER'일 때만 본다. */
  customName?: string;
}

/** 칩에 보이는 이름. 집·회사는 그대로 별칭이 된다 — 화면과 저장값이 갈라지지 않게 한 곳에 둔다. */
export const SAVED_PLACE_CHIP_LABEL: Record<SavedPlaceChip, string> = {
  HOME: '집',
  WORK: '회사',
  OTHER: '직접 입력',
};

/** 저장할 수 없는 입력(미선택·빈 이름·30자 초과)이면 null. */
export function toSavedPlaceLabel({
  chip,
  customName = '',
}: SavedPlaceLabelInput): SavedPlaceLabel | null {
  if (chip === null) {
    return null;
  }
  if (chip !== 'OTHER') {
    return { alias: SAVED_PLACE_CHIP_LABEL[chip], category: chip };
  }

  const alias = customName.trim();
  if (alias.length === 0 || alias.length > MAX_SAVED_PLACE_ALIAS_LENGTH) {
    return null;
  }
  return { alias, category: 'OTHER' };
}
