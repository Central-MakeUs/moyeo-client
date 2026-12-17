import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { renderWithQuery } from '@/shared/lib/render-with-query';
import { toast } from '@/shared/ui';

import { SavedPlaceSection } from './saved-place-section';

const ADD_HREF = '/mypage/departure/search';

const PLACES = [
  { id: 2, alias: '회사', category: 'WORK', address: '서울특별시 강남구 테헤란로 341' },
  { id: 1, alias: '집', category: 'HOME', address: '서울특별시 마포구 성산로 128' },
];

const GYM = { id: 3, alias: '헬스장', category: 'OTHER', address: '서울 마포구 양화로 45' };
const PARENTS = { id: 4, alias: '본가', category: 'OTHER', address: '서울 노원구 동일로 1414' };

let requestCount = 0;

const server = setupServer(
  http.get('*/api/me/places', () => {
    requestCount += 1;
    return HttpResponse.json({ places: PLACES });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
  requestCount = 0;
});
afterAll(() => server.close());

describe('SavedPlaceSection', () => {
  it('목록이 회사, 집이면 제목 아래 카드가 같은 순서로 보이고 출발지 추가 링크가 검색으로 간다', async () => {
    renderWithQuery(<SavedPlaceSection addHref={ADD_HREF} />);

    expect(screen.getByText('저장된 출발지')).toBeInTheDocument();
    await screen.findByText('회사');

    const aliases = screen.getAllByText(/^(회사|집)$/).map((element) => element.textContent);
    expect(aliases).toEqual(['회사', '집']);

    const addLinks = screen.getAllByRole('link', { name: '출발지 추가' });
    expect(addLinks).toHaveLength(1);
    expect(addLinks[0]).toHaveAttribute('href', ADD_HREF);
  });

  it('응답이 빈 목록이면 카드는 0개이고 출발지 추가 링크 1개만 보인다', async () => {
    server.use(http.get('*/api/me/places', () => HttpResponse.json({ places: [] })));

    renderWithQuery(<SavedPlaceSection addHref={ADD_HREF} />);

    expect(await screen.findByRole('link', { name: '출발지 추가' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: '출발지 추가' })).toHaveLength(1);
    expect(screen.queryByText('집')).not.toBeInTheDocument();
    expect(screen.queryByText('회사')).not.toBeInTheDocument();
  });

  it('응답 전에는 스켈레톤이 보이고 출발지 추가와 오류 문구는 보이지 않는다', () => {
    server.use(http.get('*/api/me/places', () => new Promise<never>(() => {})));

    renderWithQuery(<SavedPlaceSection addHref={ADD_HREF} />);

    expect(screen.getByRole('status', { name: '저장된 출발지를 불러오는 중' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '출발지 추가' })).not.toBeInTheDocument();
    expect(screen.queryByText('결과를 불러오지 못했어요')).not.toBeInTheDocument();
  });

  it('응답이 500이면 결과를 불러오지 못했어요와 다시 시도하기가 보이고 카드와 출발지 추가는 보이지 않는다', async () => {
    server.use(http.get('*/api/me/places', () => new HttpResponse(null, { status: 500 })));

    renderWithQuery(<SavedPlaceSection addHref={ADD_HREF} />);

    expect(await screen.findByText('결과를 불러오지 못했어요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '다시 시도하기' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '출발지 추가' })).not.toBeInTheDocument();
    expect(screen.queryByText('집')).not.toBeInTheDocument();
  });

  it('오류 상태에서 다시 시도하기를 누르면 목록을 다시 요청하고 성공하면 카드가 보인다', async () => {
    server.use(
      http.get(
        '*/api/me/places',
        () => {
          requestCount += 1;
          return new HttpResponse(null, { status: 500 });
        },
        { once: true }
      )
    );

    renderWithQuery(<SavedPlaceSection addHref={ADD_HREF} />);

    await userEvent.click(await screen.findByRole('button', { name: '다시 시도하기' }));

    expect(await screen.findByText('집')).toBeInTheDocument();
    await waitFor(() => expect(requestCount).toBe(2));
  });

  it('3개일 때 출발지 추가를 누르면 최대 개수 토스트가 뜨고 검색으로 가는 링크는 없다', async () => {
    server.use(http.get('*/api/me/places', () => HttpResponse.json({ places: [GYM, ...PLACES] })));
    const add = vi.spyOn(toast, 'add');
    renderWithQuery(<SavedPlaceSection addHref={ADD_HREF} />);

    await userEvent.click(await screen.findByRole('button', { name: '출발지 추가' }));

    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ description: '출발지는 최대 3개까지 저장할 수 있어요' })
    );
    expect(screen.queryByRole('link', { name: '출발지 추가' })).not.toBeInTheDocument();
  });

  it('이미 4개를 저장했으면 카드 4개가 모두 보이고 검색으로 가는 링크는 없다', async () => {
    server.use(
      http.get('*/api/me/places', () => HttpResponse.json({ places: [PARENTS, GYM, ...PLACES] }))
    );
    renderWithQuery(<SavedPlaceSection addHref={ADD_HREF} />);

    await screen.findByText('본가');

    const aliases = screen
      .getAllByText(/^(본가|헬스장|회사|집)$/)
      .map((element) => element.textContent);
    expect(aliases).toEqual(['본가', '헬스장', '회사', '집']);
    expect(screen.queryByRole('link', { name: '출발지 추가' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '출발지 추가' })).toBeInTheDocument();
  });
});
