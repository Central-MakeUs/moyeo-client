import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { SavedPlace } from '../model/saved-place';
import { SavedPlaceCard } from './saved-place-card';

const HOME: SavedPlace = {
  id: 1,
  alias: '집',
  category: 'HOME',
  displayName: '성산로 128',
  address: '서울특별시 마포구 성산로 128',
};

const WORK: SavedPlace = {
  id: 2,
  alias: '회사',
  category: 'WORK',
  displayName: '테헤란로 341',
  address: '서울특별시 강남구 테헤란로 341',
};

describe('SavedPlaceCard', () => {
  it('onSelect 없이 집 카드를 렌더하면 별칭과 주소가 보이고 버튼이 0개다', () => {
    render(<SavedPlaceCard place={HOME} />);

    expect(screen.getByText('집')).toBeInTheDocument();
    expect(screen.getByText('서울특별시 마포구 성산로 128')).toBeInTheDocument();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('category가 WORK면 회사 아이콘이, HOME이면 집 아이콘이 렌더된다', () => {
    const { container, rerender } = render(<SavedPlaceCard place={WORK} />);
    expect(container.querySelector('[data-slot="saved-place-icon"]')).toHaveAttribute(
      'data-icon',
      'place-work'
    );

    rerender(<SavedPlaceCard place={HOME} />);
    expect(container.querySelector('[data-slot="saved-place-icon"]')).toHaveAttribute(
      'data-icon',
      'place-home'
    );
  });

  it('trailing에 메뉴 버튼을 넘기면 카드 안에 메뉴 버튼이 보인다', () => {
    render(<SavedPlaceCard place={HOME} trailing={<button type="button">메뉴</button>} />);

    expect(screen.getByRole('button', { name: '메뉴' })).toBeInTheDocument();
  });

  it('onSelect 없는 카드를 클릭해도 아무 버튼 동작이 없다', async () => {
    render(<SavedPlaceCard place={HOME} />);

    await userEvent.click(screen.getByText('집'));

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });
});
