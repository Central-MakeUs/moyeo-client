'use client';

import * as React from 'react';

import { cva, type VariantProps } from 'class-variance-authority';
import { DropdownMenu as DropdownMenuPrimitive } from 'radix-ui';

import { cn } from '@/shared/lib/cn';
import { useBackHandler } from '@/shared/lib/back-handler';

import { useOverlayContainer } from '../overlay/overlay-provider';

interface DropdownMenuState {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** 마지막 조작이 터치·마우스였는지. 닫을 때 버튼으로 포커스를 돌려줄지 정한다. */
  isPointerInputRef: React.RefObject<boolean>;
}

const DropdownMenuContext = React.createContext<DropdownMenuState | null>(null);

function useDropdownMenu(): DropdownMenuState {
  const menu = React.useContext(DropdownMenuContext);
  if (!menu) {
    throw new Error('DropdownMenu의 하위 컴포넌트는 DropdownMenu 안에서 써야 합니다.');
  }
  return menu;
}

export type DropdownMenuProps = React.ComponentProps<typeof DropdownMenuPrimitive.Root>;

/**
 * 누른 버튼 바로 옆에 뜨는 메뉴. 그 버튼에 딸린 동작이 1~4개일 때 쓴다.
 * 설명이나 입력이 필요하면 Drawer를 쓴다.
 *
 * 열려 있는 동안 네이티브 뒤로가기는 페이지가 아니라 이 메뉴를 닫는다.
 */
function DropdownMenu({
  open,
  defaultOpen = false,
  onOpenChange,
  children,
  ...props
}: DropdownMenuProps): React.JSX.Element {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isPointerInputRef = React.useRef(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : uncontrolledOpen;

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  useBackHandler(() => {
    handleOpenChange(false);
    return true;
  }, isOpen);

  const menu = React.useMemo(
    () => ({ isOpen, onOpenChange: handleOpenChange, isPointerInputRef }),
    [isOpen, handleOpenChange]
  );

  return (
    <DropdownMenuContext.Provider value={menu}>
      <DropdownMenuPrimitive.Root open={isOpen} onOpenChange={handleOpenChange} {...props}>
        {children}
      </DropdownMenuPrimitive.Root>
    </DropdownMenuContext.Provider>
  );
}

export type DropdownMenuTriggerProps = React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>;

function DropdownMenuTrigger({
  onPointerDown,
  onKeyDown,
  onClick,
  ...props
}: DropdownMenuTriggerProps): React.JSX.Element {
  const { isOpen, onOpenChange, isPointerInputRef } = useDropdownMenu();

  return (
    <DropdownMenuPrimitive.Trigger
      data-slot="dropdown-menu-trigger"
      // Radix는 손가락이 닿는 순간 연다. 목록을 스크롤하려고 ⋮ 위를 짚어도 열리므로 click으로 늦춘다.
      onPointerDown={(event) => {
        onPointerDown?.(event);
        isPointerInputRef.current = true;
        event.preventDefault();
      }}
      onKeyDown={(event) => {
        isPointerInputRef.current = false;
        onKeyDown?.(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          onOpenChange(!isOpen);
        }
      }}
      {...props}
    />
  );
}

export type DropdownMenuContentProps = React.ComponentProps<typeof DropdownMenuPrimitive.Content>;

function DropdownMenuContent({
  className,
  align = 'end',
  sideOffset = 4,
  collisionPadding = 20,
  onPointerDownOutside,
  onPointerDownCapture,
  onKeyDownCapture,
  onCloseAutoFocus,
  ...props
}: DropdownMenuContentProps): React.JSX.Element {
  const overlayContainer = useOverlayContainer();
  const { onOpenChange, isPointerInputRef } = useDropdownMenu();
  const backdropRef = React.useRef<HTMLDivElement>(null);

  return (
    <>
      {/* 바깥을 눌러 닫을 때 그 탭이 밑에 있는 버튼까지 누르지 않도록 대신 받는 투명한 막. */}
      <DropdownMenuPrimitive.Portal container={overlayContainer ?? undefined}>
        <div
          ref={backdropRef}
          data-slot="dropdown-menu-backdrop"
          aria-hidden
          className="pointer-events-auto fixed inset-0 z-50"
          onClick={() => {
            isPointerInputRef.current = true;
            onOpenChange(false);
          }}
        />
      </DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Portal container={overlayContainer ?? undefined}>
        <DropdownMenuPrimitive.Content
          data-slot="dropdown-menu-content"
          align={align}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          collisionBoundary={overlayContainer}
          className={cn(
            'pointer-events-auto z-50 flex max-w-70 min-w-36 flex-col rounded-16 bg-white p-1 shadow-popover outline-none',
            'origin-(--radix-dropdown-menu-content-transform-origin) duration-150 motion-reduce:animate-none',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
            className
          )}
          onPointerDownCapture={(event) => {
            isPointerInputRef.current = true;
            onPointerDownCapture?.(event);
          }}
          onKeyDownCapture={(event) => {
            isPointerInputRef.current = false;
            onKeyDownCapture?.(event);
          }}
          onCloseAutoFocus={(event) => {
            onCloseAutoFocus?.(event);
            // 키보드로 닫으면 버튼으로 돌려주고, 터치·마우스로 닫으면 돌려주지 않는다.
            // 돌려주면 버튼에 포커스 테두리가 남아 선택된 것처럼 보인다.
            if (isPointerInputRef.current) {
              event.preventDefault();
            }
          }}
          onPointerDownOutside={(event) => {
            onPointerDownOutside?.(event);
            // Radix는 손가락이 닿는 순간 닫는다. 막이 먼저 사라지지 않게 click까지 기다린다.
            if (event.detail.originalEvent.target === backdropRef.current) {
              event.preventDefault();
            }
          }}
          {...props}
        />
      </DropdownMenuPrimitive.Portal>
    </>
  );
}

const dropdownMenuItemVariants = cva(
  [
    'flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-12 px-3 py-2 text-medium-14 outline-none select-none',
    'data-highlighted:bg-neutral-20 active:bg-neutral-50',
    'data-disabled:pointer-events-none data-disabled:text-neutral-300',
  ],
  {
    variants: {
      variant: {
        default: 'text-neutral-900',
        destructive: 'text-destructive',
      },
    },
    defaultVariants: { variant: 'default' },
  }
);

export type DropdownMenuItemProps = React.ComponentProps<typeof DropdownMenuPrimitive.Item> &
  VariantProps<typeof dropdownMenuItemVariants>;

function DropdownMenuItem({
  className,
  variant = 'default',
  ...props
}: DropdownMenuItemProps): React.JSX.Element {
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-variant={variant}
      className={cn(dropdownMenuItemVariants({ variant }), className)}
      {...props}
    />
  );
}

export { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger };
