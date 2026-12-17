import type * as React from 'react';

import { cn } from '@/shared/lib/cn';
import { Icon, type IconName } from '@/shared/ui/icon';

import type { SavedPlace, SavedPlaceCategory } from '../model/saved-place';

/** `default`는 흰 카드와 컬러 아이콘(마이페이지), `muted`는 둘 다 회색(출발지 검색). */
export type SavedPlaceTone = 'default' | 'muted';

const CATEGORY_ICON: Record<SavedPlaceTone, Record<SavedPlaceCategory, IconName>> = {
  default: { HOME: 'place-home', WORK: 'place-work', OTHER: 'place-other' },
  muted: { HOME: 'place-home-gray', WORK: 'place-work-gray', OTHER: 'place-other-gray' },
};

export interface SavedPlaceCardProps {
  place: SavedPlace;
  /** 없으면 정적 카드, 있으면 버튼. 무엇을 할지는 호출부가 정한다. */
  onSelect?: (place: SavedPlace) => void;
  /** 수정·삭제 확장 자리. */
  trailing?: React.ReactNode;
  tone?: SavedPlaceTone;
  className?: string;
}

export function SavedPlaceCard({
  place,
  onSelect,
  trailing,
  tone = 'default',
  className,
}: SavedPlaceCardProps): React.JSX.Element {
  const iconName = CATEGORY_ICON[tone][place.category];

  const body = (
    <>
      <span data-slot="saved-place-icon" data-icon={iconName} className="flex shrink-0">
        <Icon name={iconName} size={28} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <span className="truncate text-semibold-12 text-neutral-400">{place.alias}</span>
        <span className="truncate text-bold-14 text-neutral-600">{place.address}</span>
      </span>
    </>
  );

  const cardClassName = cn(
    'flex w-full items-center gap-4 rounded-10 px-4 py-3.5',
    tone === 'muted' ? 'bg-neutral-10' : 'bg-neutral-0'
  );

  if (!onSelect) {
    return (
      <div data-slot="saved-place-card" className={cn(cardClassName, className)}>
        {body}
        {trailing}
      </div>
    );
  }

  return (
    <div data-slot="saved-place-card" className={cn('flex items-center', className)}>
      <button
        type="button"
        onClick={() => onSelect(place)}
        className={cn(
          cardClassName,
          'outline-none focus-visible:ring-3 focus-visible:ring-accessible-300'
        )}
      >
        {body}
      </button>
      {trailing}
    </div>
  );
}
