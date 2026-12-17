import type { DepartureDraft } from './departure-draft';
import type { SavedPlace } from './saved-place';
import { toPlaceLabel } from './to-place-label';

/**
 * 저장된 출발지를 화면이 고른 출발지로 바꾼다.
 *
 * 별칭(`집`)은 넘기지 않는다. 이 이름은 모임의 다른 참여자에게도 보이므로 장소 이름을 쓴다.
 */
export function toDepartureDraft(place: SavedPlace): DepartureDraft {
  return {
    name: toPlaceLabel(place),
    address: place.address,
    latitude: place.latitude,
    longitude: place.longitude,
  };
}
