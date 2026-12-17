import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAddSavedPlaceStore } from '@/features/saved-place/add-saved-place';
import type { Result, SavePlaceRequest } from '@/shared/api';
import { renderWithQuery } from '@/shared/lib/render-with-query';
import { toast } from '@/shared/ui';

import { SavedPlaceLabelPage } from './saved-place-label-page';

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push: vi.fn(), back: vi.fn() }),
}));

const HAPJEONG: Result = {
  type: 'STATION',
  displayName: '합정역 2호선',
  address: '서울 마포구 양화로 지하 55',
  latitude: 37.549,
  longitude: 126.913,
};

let requestBody: SavePlaceRequest | null = null;

const server = setupServer(
  http.post('*/api/me/places', async ({ request }) => {
    requestBody = (await request.json()) as SavePlaceRequest;
    return HttpResponse.json({ id: 3 }, { status: 201 });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  // afterEach에서 비우면 늦다. 거기서 selected를 null로 되돌릴 때 아직 마운트된 화면의 가드가 replace를 부른다.
  replace.mockReset();
  useAddSavedPlaceStore.setState({ selected: HAPJEONG });
});
afterEach(() => {
  server.resetHandlers();
  requestBody = null;
  vi.restoreAllMocks();
  useAddSavedPlaceStore.setState({ selected: null });
});
afterAll(() => server.close());

describe('SavedPlaceLabelPage', () => {
  it('selected 주소가 서울 마포구 양화로 지하 55면 제목·주소·칩 3개가 보이고 저장은 비활성이다', () => {
    renderWithQuery(<SavedPlaceLabelPage />);

    expect(screen.getByText('출발지 이름을 선택해주세요')).toBeInTheDocument();
    expect(screen.getByText('서울 마포구 양화로 지하 55')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '집' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '회사' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '직접 입력' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '저장' })).toBeDisabled();
  });

  it('직접 입력을 누르면 출발지 이름 입력 필드가 나타나고, 모여네 집을 입력하면 저장이 활성화된다', async () => {
    renderWithQuery(<SavedPlaceLabelPage />);
    expect(screen.queryByRole('textbox', { name: '출발지 이름' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: '직접 입력' }));

    const nameField = screen.getByRole('textbox', { name: '출발지 이름' });
    expect(screen.getByRole('button', { name: '저장' })).toBeDisabled();

    await userEvent.type(nameField, '모여네 집');

    expect(screen.getByRole('button', { name: '저장' })).toBeEnabled();
  });

  it('마이페이지에서 들어와 집을 저장해 201이면 본문이 alias 집·category HOME이고 두 단계 되감으며 replace와 토스트는 없다', async () => {
    // 마이페이지 → 검색 → 이름
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(3);
    const go = vi.spyOn(window.history, 'go').mockImplementation(() => {});
    const add = vi.spyOn(toast, 'add');
    renderWithQuery(<SavedPlaceLabelPage />);

    await userEvent.click(screen.getByRole('radio', { name: '집' }));
    await userEvent.click(screen.getByRole('button', { name: '저장' }));

    await waitFor(() => expect(go).toHaveBeenCalledWith(-2));
    expect(requestBody).toMatchObject({ alias: '집', category: 'HOME' });
    expect(replace).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });

  it('검색 주소로 바로 들어와 되감을 기록이 부족하면 저장 후 /mypage로 replace한다', async () => {
    // 검색 → 이름
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(2);
    const go = vi.spyOn(window.history, 'go').mockImplementation(() => {});
    renderWithQuery(<SavedPlaceLabelPage />);

    await userEvent.click(screen.getByRole('radio', { name: '집' }));
    await userEvent.click(screen.getByRole('button', { name: '저장' }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/mypage'));
    expect(go).not.toHaveBeenCalled();
  });

  it('회사를 고르고 저장해 500이면 실패 토스트가 뜨고 replace하지 않으며 저장이 다시 활성화된다', async () => {
    server.use(http.post('*/api/me/places', () => new HttpResponse(null, { status: 500 })));
    const add = vi.spyOn(toast, 'add');
    renderWithQuery(<SavedPlaceLabelPage />);

    await userEvent.click(screen.getByRole('radio', { name: '회사' }));
    await userEvent.click(screen.getByRole('button', { name: '저장' }));

    await waitFor(() =>
      expect(add).toHaveBeenCalledWith(
        expect.objectContaining({ description: '출발지 저장에 실패했어요.' })
      )
    );
    expect(replace).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole('button', { name: '저장' })).toBeEnabled());
  });

  it('selected가 null인 채로 렌더하면 /mypage로 replace한다', async () => {
    useAddSavedPlaceStore.setState({ selected: null });

    renderWithQuery(<SavedPlaceLabelPage />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/mypage'));
  });
});
