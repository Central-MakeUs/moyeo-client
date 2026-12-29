import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ParticipantCountField } from './participant-count-field';

describe('ParticipantCountField', () => {
  it('min이 4면 4명부터 고를 수 있고 3명은 목록에 없다', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ParticipantCountField value={5} min={4} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /참여 인원수/ }));
    await screen.findByText('참여 인원 선택');

    expect(screen.queryByText('3명')).not.toBeInTheDocument();
    await user.click(screen.getByText('4명'));
    expect(onChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: '선택' }));
    expect(onChange).toHaveBeenCalledWith(4);
  });
});
