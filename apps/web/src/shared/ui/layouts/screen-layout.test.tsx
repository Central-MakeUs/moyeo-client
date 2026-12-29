import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ScreenLayout } from './screen-layout';

describe('ScreenLayout', () => {
  it('상단 바와 하단 영역은 스크롤되는 본문 밖에 둔다', () => {
    render(
      <ScreenLayout topBar={<header>상단 바</header>} footer={<button>저장</button>}>
        <p>본문</p>
      </ScreenLayout>
    );

    const content = within(screen.getByRole('main'));

    expect(content.getByText('본문')).toBeInTheDocument();
    expect(content.queryByText('상단 바')).not.toBeInTheDocument();
    expect(content.queryByRole('button', { name: '저장' })).not.toBeInTheDocument();
    expect(screen.getByText('상단 바')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '저장' })).toBeInTheDocument();
  });
});
