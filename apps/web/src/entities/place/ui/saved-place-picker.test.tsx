import { screen, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithQuery } from '@/shared/lib/render-with-query';

import { SavedPlacePicker } from './saved-place-picker';

const PLACES = [
  { id: 2, alias: '회사', category: 'WORK', address: '서울특별시 강남구 테헤란로 341' },
  { id: 1, alias: '집', category: 'HOME', address: '서울특별시 마포구 성산로 128' },
];

const LOADING_LABEL = '저장된 출발지를 불러오는 중';

let requestCount = 0;

const server = setupServer(
  http.get('*/api/me/places', () => {
    requestCount += 1;
    return HttpResponse.json({ places: PLACES });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  requestCount = 0;
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('SavedPlacePicker', () => {
  it('저장된 출발지가 2개면 제목 아래에 회색 아이콘 카드 버튼 2개가 보인다', async () => {
    const { container } = renderWithQuery(<SavedPlacePicker onSelect={vi.fn()} />);

    expect(await screen.findByRole('button', { name: /회사/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /집/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '저장된 출발지' })).toBeInTheDocument();

    const icons = Array.from(container.querySelectorAll('[data-slot="saved-place-icon"]'));
    expect(icons.map((icon) => icon.getAttribute('data-icon'))).toEqual([
      'place-work-gray',
      'place-home-gray',
    ]);
  });

  it('저장된 출발지가 0개면 없다는 안내와 마이페이지 안내가 보이고 카드는 0개다', async () => {
    server.use(http.get('*/api/me/places', () => HttpResponse.json({ places: [] })));

    renderWithQuery(<SavedPlacePicker onSelect={vi.fn()} />);

    expect(await screen.findByText(/저장된 출발지가 없어요/)).toBeInTheDocument();
    expect(screen.getByText(/출발지는 마이페이지에서 저장할 수 있어요/)).toBeInTheDocument();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('조회가 500이면 제목도 오류 문구도 보이지 않는다', async () => {
    server.use(
      http.get('*/api/me/places', () => {
        requestCount += 1;
        return new HttpResponse(null, { status: 500 });
      })
    );

    const { container } = renderWithQuery(<SavedPlacePicker onSelect={vi.fn()} />);

    await waitFor(() => expect(requestCount).toBe(1));
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it('응답 전에는 스켈레톤 1장이 보이고 빈 상태 안내는 보이지 않는다', () => {
    server.use(http.get('*/api/me/places', () => new Promise<never>(() => {})));

    renderWithQuery(<SavedPlacePicker onSelect={vi.fn()} />);

    const loading = screen.getByRole('status', { name: LOADING_LABEL });
    expect(loading.children).toHaveLength(1);
    expect(screen.queryByText(/저장된 출발지가 없어요/)).not.toBeInTheDocument();
  });
});
