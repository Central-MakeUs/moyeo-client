import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

import { useParticipationDraft } from '@/features/meeting/invite-participation';
import { renderWithQuery } from '@/shared/lib/render-with-query';

import { DepartureSearchPage } from './departure-search-page';

const { push, replace, search } = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  search: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace }),
}));

vi.mock('@/shared/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/api')>()),
  search,
}));

const IDENTITY = {
  kind: 'guest',
  inviteToken: 'ABC123',
  nickname: '소미',
  password: '1234',
} as const;

const GANGNAM_RESULT = {
  displayName: '강남역',
  address: '서울 강남구 강남대로 396',
  latitude: 37.4979,
  longitude: 127.0276,
};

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
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(() => {
  placesRequestCount = 0;
  push.mockReset();
  replace.mockReset();
  search.mockReset();
  search.mockResolvedValue({ results: [GANGNAM_RESULT] });
  useParticipationDraft.setState({
    identity: IDENTITY,
    scheduleResponse: null,
    departure: null,
    transportationMode: null,
  });
});

describe('DepartureSearchPage', () => {
  it('검색 결과를 고르면 초안에 출발지가 저장되고 출발지 화면으로 돌아간다', async () => {
    const user = userEvent.setup();
    renderWithQuery(<DepartureSearchPage inviteToken="ABC123" />);

    await user.type(screen.getByRole('searchbox'), '강남');
    await user.click(await screen.findByRole('button', { name: /강남역/ }));

    expect(search).toHaveBeenCalledWith(
      { keyword: '강남' },
      { inviteCode: 'ABC123' },
      undefined,
      expect.anything()
    );
    expect(useParticipationDraft.getState().departure).toEqual({
      name: '강남역',
      address: '서울 강남구 강남대로 396',
      latitude: 37.4979,
      longitude: 127.0276,
    });
    expect(push).toHaveBeenCalledWith('/i/ABC123/respond/departure');
  });

  it('회원 초안이면 검색 결과를 회원 초안에 저장한다', async () => {
    useParticipationDraft.getState().reset();
    useParticipationDraft.setState({
      identity: { kind: 'member', inviteToken: 'ABC123', nickname: '소미' },
      departure: null,
    });
    const user = userEvent.setup();
    renderWithQuery(<DepartureSearchPage inviteToken="ABC123" />);

    await user.type(screen.getByRole('searchbox'), '강남');
    await user.click(await screen.findByRole('button', { name: /강남역/ }));

    expect(useParticipationDraft.getState().departure).toEqual({
      name: '강남역',
      address: '서울 강남구 강남대로 396',
      latitude: 37.4979,
      longitude: 127.0276,
    });
  });

  it('회원이 저장된 집 카드를 탭하면 초안의 출발지가 성산로 128이 되고 출발지 화면으로 간다', async () => {
    useParticipationDraft.setState({
      identity: { kind: 'member', inviteToken: 'ABC123', nickname: '소미' },
    });
    const user = userEvent.setup();
    renderWithQuery(<DepartureSearchPage inviteToken="ABC123" />);

    await user.click(await screen.findByRole('button', { name: /집/ }));

    expect(useParticipationDraft.getState().departure).toEqual({
      name: '성산로 128',
      address: '서울특별시 마포구 성산로 128',
      latitude: 37.56,
      longitude: 126.9,
    });
    expect(push).toHaveBeenCalledWith('/i/ABC123/respond/departure');
  });

  it('게스트면 저장된 출발지 영역이 없고 저장 목록을 0회 요청한다', async () => {
    const user = userEvent.setup();
    renderWithQuery(<DepartureSearchPage inviteToken="ABC123" />);

    expect(screen.getByText('서울·경기 내 출발지를 검색해주세요')).toBeInTheDocument();
    expect(screen.queryByText('저장된 출발지')).not.toBeInTheDocument();

    // 검색 응답까지 기다린 뒤 세야 늦게 나가는 요청도 잡는다.
    await user.type(screen.getByRole('searchbox'), '강남');
    await screen.findByRole('button', { name: /강남역/ });
    expect(placesRequestCount).toBe(0);
  });

  it('뒤로가기를 탭하면 초안을 바꾸지 않고 출발지 화면으로 돌아간다', async () => {
    const user = userEvent.setup();
    renderWithQuery(<DepartureSearchPage inviteToken="ABC123" />);

    await user.click(screen.getByRole('button', { name: '뒤로가기' }));

    expect(useParticipationDraft.getState().departure).toBeNull();
    expect(push).toHaveBeenCalledWith('/i/ABC123/respond/departure');
  });

  it('초안이 없으면 게스트 진입 화면으로 돌려보낸다', () => {
    useParticipationDraft.setState({ identity: null });

    renderWithQuery(<DepartureSearchPage inviteToken="ABC123" />);

    expect(replace).toHaveBeenCalledWith('/i/ABC123/guest');
  });

  it('다른 초대의 초안이면 현재 초대의 게스트 진입 화면으로 돌려보낸다', () => {
    useParticipationDraft.setState({
      identity: { kind: 'guest', inviteToken: 'OTHER', nickname: '소미', password: '1234' },
    });

    renderWithQuery(<DepartureSearchPage inviteToken="ABC123" />);

    expect(replace).toHaveBeenCalledWith('/i/ABC123/guest');
  });
});
