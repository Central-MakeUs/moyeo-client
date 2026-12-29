'use client';

import type * as React from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog';

export interface DiscardChangesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 저장하지 않고 나가기로 했을 때. */
  onDiscard: () => void;
}

/** 바꾼 내용을 저장하지 않고 나가려 할 때의 확인 팝업. 강조하는 버튼은 `계속 수정`이다. */
export function DiscardChangesDialog({
  open,
  onOpenChange,
  onDiscard,
}: DiscardChangesDialogProps): React.JSX.Element {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>수정을 그만둘까요?</AlertDialogTitle>
          <AlertDialogDescription>지금 나가면 변경한 내용이 저장되지 않아요</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onDiscard}>나가기</AlertDialogCancel>
          <AlertDialogAction>계속 수정</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
