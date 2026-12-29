'use client';

import type * as React from 'react';

import { Button, Drawer, DrawerBody, DrawerContent, DrawerTitle } from '@/shared/ui';

export interface SavedPlaceMenuDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** 저장된 출발지 더보기 메뉴 (Figma `95:4228`). */
export function SavedPlaceMenuDrawer({
  open,
  onOpenChange,
  onEdit,
  onDelete,
}: SavedPlaceMenuDrawerProps): React.JSX.Element {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        {/* 시안에 제목이 없다. 스크린 리더에는 이름이 있어야 한다. */}
        <DrawerTitle className="sr-only">저장된 출발지 메뉴</DrawerTitle>
        <DrawerBody className="flex w-full flex-col gap-3 pb-11">
          <Button variant="outline" fullWidth onClick={onEdit}>
            수정
          </Button>
          <Button variant="outline" fullWidth onClick={onDelete}>
            삭제
          </Button>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
