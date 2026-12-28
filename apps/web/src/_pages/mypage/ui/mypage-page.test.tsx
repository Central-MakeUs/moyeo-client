import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { renderWithQuery } from '@/shared/lib/render-with-query';

import { MyPage } from './mypage-page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock('@/entities/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/entities/session')>()),
  useSession: () => ({ status: 'authenticated', viewer: { id: 1, nickname: '모여' } }),
}));

const server = setupServer(
  http.get('*/api/me/places', () =>
    HttpResponse.json({
      places: [{ id: 1, alias: '집', category: 'HOME', address: '서울특별시 마포구 성산로 128' }],
    })
  ),
  http.get('*/api/users/me/profile-image', () => new HttpResponse(null, { status: 404 }))
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('MyPage', () => {
  it('목록 응답이 있으면 닉네임 아래에 저장된 출발지 섹션이, 그 아래에 도움말 섹션이 보인다', async () => {
    renderWithQuery(<MyPage />);

    await screen.findByText('집');

    const nickname = screen.getByText('모여');
    const savedPlaceTitle = screen.getByText('저장된 출발지');
    const helpTitle = screen.getByText('도움말');

    expect(nickname.compareDocumentPosition(savedPlaceTitle)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
    expect(savedPlaceTitle.compareDocumentPosition(helpTitle)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  it('목록 응답이 500이어도 닉네임·도움말·로그아웃 영역은 그대로 보인다', async () => {
    server.use(http.get('*/api/me/places', () => new HttpResponse(null, { status: 500 })));

    renderWithQuery(<MyPage />);

    expect(await screen.findByText('결과를 불러오지 못했어요')).toBeInTheDocument();
    expect(screen.getByText('모여')).toBeInTheDocument();
    expect(screen.getByText('도움말')).toBeInTheDocument();
    expect(screen.getByText('로그아웃')).toBeInTheDocument();
  });

  it('프로필 사진 조회가 500이어도 기본 아바타와 나머지 영역이 그대로 보인다', async () => {
    server.use(
      http.get('*/api/users/me/profile-image', () => new HttpResponse(null, { status: 500 }))
    );

    const { container } = renderWithQuery(<MyPage />);

    expect(await screen.findByText('집')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '프로필 사진 변경' })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="avatar-fallback"]')).toBeInTheDocument();
    expect(screen.getByText('도움말')).toBeInTheDocument();
  });
});
