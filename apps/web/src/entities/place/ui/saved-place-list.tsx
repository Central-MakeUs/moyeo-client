import type * as React from 'react';

import type { SavedPlace } from '../model/saved-place';
import { SavedPlaceCard, type SavedPlaceTone } from './saved-place-card';

export interface SavedPlaceListProps {
  places: SavedPlace[];
  onSelect?: (place: SavedPlace) => void;
  tone?: SavedPlaceTone;
}

export function SavedPlaceList({ places, onSelect, tone }: SavedPlaceListProps): React.JSX.Element {
  return (
    <ul className="flex flex-col gap-2.5">
      {places.map((place) => (
        <li key={place.id}>
          <SavedPlaceCard place={place} onSelect={onSelect} tone={tone} />
        </li>
      ))}
    </ul>
  );
}
