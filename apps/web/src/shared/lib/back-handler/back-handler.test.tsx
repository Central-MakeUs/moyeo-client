import { render } from '@testing-library/react';
import type * as React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { runBackHandlers, useBackHandler } from './back-handler';
import { StackScreenProvider } from '../navigation';

interface ScreenProps {
  isActive: boolean;
  onBack?: () => void;
}

function BackHandlerScreen({ onBack }: { onBack: () => void }): null {
  useBackHandler(() => {
    onBack();
    return true;
  });
  return null;
}

function Screen({ isActive, onBack }: ScreenProps): React.JSX.Element {
  return (
    <StackScreenProvider value={{ isInStack: true, isActive, hasEntered: true }}>
      {onBack && <BackHandlerScreen onBack={onBack} />}
    </StackScreenProvider>
  );
}

describe('useBackHandler (스택 화면)', () => {
  it('맨 위 화면에 핸들러가 없어도 아래 화면의 핸들러를 대신 실행하지 않는다', () => {
    const onLowerBack = vi.fn();
    render(
      <>
        <Screen isActive={false} onBack={onLowerBack} />
        <Screen isActive />
      </>
    );

    expect(runBackHandlers()).toBe(false);
    expect(onLowerBack).not.toHaveBeenCalled();
  });

  it('위 화면이 닫혀 다시 맨 위가 되면 그 화면의 핸들러가 실행된다', () => {
    const onBack = vi.fn();
    const { rerender } = render(<Screen isActive={false} onBack={onBack} />);

    rerender(<Screen isActive onBack={onBack} />);

    expect(runBackHandlers()).toBe(true);
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
