import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithQuery } from '@/shared/lib/render-with-query';
import { toast } from '@/shared/ui';

import { SavedPlaceEditPage } from './saved-place-edit-page';

const { router, search } = vi.hoisted(() => ({
  router: { replace: vi.fn(), push: vi.fn(), back: vi.fn() },
  search: { value: '' },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(search.value),
}));

const PLACES = [
  { id: 3, alias: '모여네 집', category: 'OTHER', address: '서울특별시 마포구 성산로 128' },
  { id: 2, alias: '회사', category: 'WORK', address: '서울특별시 강남구 테헤란로 341' },
];

let patched: { id: string; body: unknown } | null = null;

const server = setupServer(
  http.get('*/api/me/places', () => HttpResponse.json({ places: PLACES })),
  http.patch('*/api/me/places/:id', async ({ params, request }) => {
    const body = (await request.json()) as object;
    patched = { id: String(params.id), body };
    return HttpResponse.json({ ...PLACES[0], ...body });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  router.replace.mockReset();
  router.back.mockReset();
  search.value = 'placeId=3';
  patched = null;
  // 마이페이지 → 수정
  vi.spyOn(window.history, 'length', 'get').mockReturnValue(2);
});
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

describe('SavedPlaceEditPage', () => {
  it('모여네 집(OTHER)이면 주소와 선택된 직접 입력 칩, 입력값 모여네 집이 보인다', async () => {
    renderWithQuery(<SavedPlaceEditPage />);

    expect(await screen.findByText('서울특별시 마포구 성산로 128')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '직접 입력' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: '출발지 이름' })).toHaveValue('모여네 집');
  });

  it('회사(WORK)면 회사 칩이 선택돼 있고 이름 입력 필드가 없다', async () => {
    search.value = 'placeId=2';
    renderWithQuery(<SavedPlaceEditPage />);

    expect(await screen.findByRole('radio', { name: '회사' })).toBeChecked();
    expect(screen.queryByRole('textbox', { name: '출발지 이름' })).not.toBeInTheDocument();
  });

  it('회사를 고르고 저장하면 id 3에 alias 회사·category WORK를 보내고 마이페이지로 되감는다', async () => {
    renderWithQuery(<SavedPlaceEditPage />);

    await userEvent.click(await screen.findByRole('radio', { name: '회사' }));
    await userEvent.click(screen.getByRole('button', { name: '저장' }));

    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    expect(patched).toEqual({ id: '3', body: { alias: '회사', category: 'WORK' } });
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('이름을 모두 지우면 저장이 비활성이다', async () => {
    renderWithQuery(<SavedPlaceEditPage />);

    await userEvent.clear(await screen.findByRole('textbox', { name: '출발지 이름' }));

    expect(screen.getByRole('button', { name: '저장' })).toBeDisabled();
  });

  it('처음 열어 바꾼 것이 없으면 저장이 비활성이고, 회사를 고르면 활성화되며, 직접 입력으로 되돌리면 다시 비활성이다', async () => {
    renderWithQuery(<SavedPlaceEditPage />);

    const customChip = await screen.findByRole('radio', { name: '직접 입력' });
    expect(screen.getByRole('button', { name: '저장' })).toBeDisabled();

    await userEvent.click(screen.getByRole('radio', { name: '회사' }));
    expect(screen.getByRole('button', { name: '저장' })).toBeEnabled();

    await userEvent.click(customChip);
    expect(screen.getByRole('button', { name: '저장' })).toBeDisabled();
  });

  it('이름 뒤에 공백만 붙이면 저장될 값이 같아 저장이 비활성이다', async () => {
    renderWithQuery(<SavedPlaceEditPage />);

    const nameField = await screen.findByRole('textbox', { name: '출발지 이름' });
    await userEvent.type(nameField, ' ');
    expect(screen.getByRole('button', { name: '저장' })).toBeDisabled();

    await userEvent.type(nameField, '2');
    expect(screen.getByRole('button', { name: '저장' })).toBeEnabled();
  });

  it('주소로 바로 들어와 되감을 기록이 없으면 저장 후 /mypage로 replace한다', async () => {
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(1);
    renderWithQuery(<SavedPlaceEditPage />);

    await userEvent.click(await screen.findByRole('radio', { name: '회사' }));
    await userEvent.click(screen.getByRole('button', { name: '저장' }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/mypage'));
    expect(router.back).not.toHaveBeenCalled();
  });

  it('PATCH가 500이면 실패 토스트가 뜨고 이동하지 않으며 입력한 이름이 남는다', async () => {
    server.use(http.patch('*/api/me/places/:id', () => new HttpResponse(null, { status: 500 })));
    const add = vi.spyOn(toast, 'add');
    renderWithQuery(<SavedPlaceEditPage />);

    const nameField = await screen.findByRole('textbox', { name: '출발지 이름' });
    await userEvent.clear(nameField);
    await userEvent.type(nameField, '본가');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));

    await waitFor(() =>
      expect(add).toHaveBeenCalledWith(
        expect.objectContaining({ description: '출발지 수정에 실패했어요.' })
      )
    );
    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: '출발지 이름' })).toHaveValue('본가');
    await waitFor(() => expect(screen.getByRole('button', { name: '저장' })).toBeEnabled());
  });

  it('목록에 없는 placeId 99면 /mypage로 replace한다', async () => {
    search.value = 'placeId=99';
    renderWithQuery(<SavedPlaceEditPage />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/mypage'));
  });

  it('목록 조회가 500이면 /mypage로 replace한다', async () => {
    server.use(http.get('*/api/me/places', () => new HttpResponse(null, { status: 500 })));
    renderWithQuery(<SavedPlaceEditPage />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/mypage'));
  });
});
