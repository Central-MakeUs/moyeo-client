import { afterEach, describe, expect, it } from 'vitest';

import { useAddSavedPlaceStore } from './add-saved-place-store';

afterEach(() => {
  useAddSavedPlaceStore.setState({ selected: null });
});

describe('useAddSavedPlaceStore', () => {
  it('select(result) 후 reset()하면 selected가 null이다', () => {
    const result = {
      type: 'STATION' as const,
      displayName: '합정역 2호선',
      latitude: 1,
      longitude: 2,
    };

    useAddSavedPlaceStore.getState().select(result);
    expect(useAddSavedPlaceStore.getState().selected).toBe(result);

    useAddSavedPlaceStore.getState().reset();
    expect(useAddSavedPlaceStore.getState().selected).toBeNull();
  });
});
