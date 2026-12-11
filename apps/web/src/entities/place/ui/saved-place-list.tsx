import type * as React from 'react';

import type { SavedPlace } from '../model/saved-place';
import { SavedPlaceCard } from './saved-place-card';

export interface SavedPlaceListProps {
  places: SavedPlace[];
  onSelect?: (place: SavedPlace) => void;
}

export function SavedPlaceList({ places, onSelect }: SavedPlaceListProps): React.JSX.Element {
  return (
    <ul className="flex flex-col gap-2.5">
      {places.map((place) => (
        <li key={place.id}>
          <SavedPlaceCard place={place} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  );
}
