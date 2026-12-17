import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useEditDepartureDraft } from '@/features/meeting/edit-response';
import { renderWithQuery } from '@/shared/lib/render-with-query';

import { EditDepartureSearchPage } from './edit-departure-search-page';

const { back, useSession } = vi.hoisted(() => ({ back: vi.fn(), useSession: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back }),
  useSearchParams: () => new URLSearchParams('code=ABC123'),
}));

vi.mock('@/entities/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/entities/session')>()),
  useSession,
}));

const HOME = {
  id: 1,
  alias: '집',
  category: 'HOME',
  displayName: '성산로 128',
  address: '서울특별시 마포구 성산로 128',
  latitude: 37.56,
  longitude: 126.9,
};

let placesRequestCount = 0;

const server = setupServer(
  http.get('*/api/me/places', () => {
    placesRequestCount += 1;
    return HttpResponse.json({ places: [HOME] });
  }),
  http.post('*/api/departure-places/searches', () => HttpResponse.json({ results: [] }))
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  back.mockReset();
  placesRequestCount = 0;
  useSession.mockReturnValue({
    status: 'authenticated',
    accessToken: 'test-token',
    viewer: { id: 1, nickname: '소미', onboardingCompleted: true },
  });
  useEditDepartureDraft.getState().close();
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('EditDepartureSearchPage', () => {
  it('로그인 회원이 저장된 집 카드를 탭하면 초안의 출발지가 성산로 128이 되고 되감는다', async () => {
    renderWithQuery(<EditDepartureSearchPage />);

    await userEvent.click(await screen.findByRole('button', { name: /집/ }));

    expect(useEditDepartureDraft.getState().departure).toEqual({
      name: '성산로 128',
      address: '서울특별시 마포구 성산로 128',
      latitude: 37.56,
      longitude: 126.9,
    });
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('로그인하지 않은 게스트면 저장된 출발지 영역이 없고 저장 목록을 0회 요청한다', async () => {
    useSession.mockReturnValue({ status: 'anonymous' });
    renderWithQuery(<EditDepartureSearchPage />);

    expect(screen.getByText('서울·경기 내 출발지를 검색해주세요')).toBeInTheDocument();
    expect(screen.queryByText('저장된 출발지')).not.toBeInTheDocument();

    // 검색 응답까지 기다린 뒤 세야 늦게 나가는 요청도 잡는다.
    await userEvent.type(screen.getByRole('searchbox'), '강남');
    await screen.findByText(/검색 결과가 없어요/);
    expect(placesRequestCount).toBe(0);
  });
});
