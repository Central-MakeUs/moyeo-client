import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { StackScreenProvider } from './stack-screen';
import { useAppSearchParams } from './use-app-search-params';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('placeId=99'),
}));

describe('useAppSearchParams', () => {
  it('스택 화면이 아니면 지금 주소의 placeId 99를 준다', () => {
    const { result } = renderHook(() => useAppSearchParams());

    expect(result.current.get('placeId')).toBe('99');
  });

  it('스택 화면이면 주소가 placeId 99여도 열 때 받은 3을 준다', () => {
    const { result } = renderHook(() => useAppSearchParams(), {
      wrapper: ({ children }) => (
        <StackScreenProvider
          value={{ isInStack: true, isActive: false, hasEntered: true, params: { placeId: '3' } }}
        >
          {children}
        </StackScreenProvider>
      ),
    });

    expect(result.current.get('placeId')).toBe('3');
  });
});
