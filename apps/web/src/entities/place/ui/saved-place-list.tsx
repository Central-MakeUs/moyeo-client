import type * as React from 'react';

import type { SavedPlace } from '../model/saved-place';
import { SavedPlaceCard, type SavedPlaceTone } from './saved-place-card';

export interface SavedPlaceListProps {
  places: SavedPlace[];
  onSelect?: (place: SavedPlace) => void;
  tone?: SavedPlaceTone;
  /** 카드 오른쪽에 둘 동작(더보기 버튼 등). */
  renderTrailing?: (place: SavedPlace) => React.ReactNode;
}

export function SavedPlaceList({
  places,
  onSelect,
  tone,
  renderTrailing,
}: SavedPlaceListProps): React.JSX.Element {
  return (
    <ul className="flex flex-col gap-2.5">
      {places.map((place) => (
        <li key={place.id}>
          <SavedPlaceCard
            place={place}
            onSelect={onSelect}
            tone={tone}
            trailing={renderTrailing?.(place)}
          />
        </li>
      ))}
    </ul>
  );
}
