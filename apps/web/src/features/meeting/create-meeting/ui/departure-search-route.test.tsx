import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithQuery } from '@/shared/lib/render-with-query';

import { useCreateMeetingDraft } from '../model/create-meeting-draft';
import { DepartureSearchRoute } from './departure-search-route';

const HOME = {
  id: 1,
  alias: '집',
  category: 'HOME',
  displayName: '성산로 128',
  address: '서울특별시 마포구 성산로 128',
  latitude: 37.56,
  longitude: 126.9,
};

const server = setupServer(
  http.get('*/api/me/places', () => HttpResponse.json({ places: [HOME] }))
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => useCreateMeetingDraft.getState().reset());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('DepartureSearchRoute', () => {
  it('저장된 집 카드를 탭하면 초안의 출발지가 성산로 128이 되고 onClose가 1번 호출된다', async () => {
    const onClose = vi.fn();
    renderWithQuery(<DepartureSearchRoute onClose={onClose} />);

    await userEvent.click(await screen.findByRole('button', { name: /집/ }));

    expect(useCreateMeetingDraft.getState().departure).toEqual({
      name: '성산로 128',
      address: '서울특별시 마포구 성산로 128',
      latitude: 37.56,
      longitude: 126.9,
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
