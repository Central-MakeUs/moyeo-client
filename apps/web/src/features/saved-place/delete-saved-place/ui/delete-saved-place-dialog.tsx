'use client';

import type * as React from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui';

import { useDeleteSavedPlace } from '../api/use-delete-saved-place';

export interface DeleteSavedPlaceDialogProps {
  placeId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** 저장된 출발지 삭제 확인창 (Figma `95:4292`). */
export function DeleteSavedPlaceDialog({
  placeId,
  open,
  onOpenChange,
}: DeleteSavedPlaceDialogProps): React.JSX.Element {
  const { deletePlace, isDeleting } = useDeleteSavedPlace({
    onSettled: () => onOpenChange(false),
  });

  const handleOpenChange = (nextOpen: boolean) => {
    // 결과를 알기 전에 기기 뒤로가기나 Escape로 닫히지 않게 한다.
    if (isDeleting) {
      return;
    }
    onOpenChange(nextOpen);
  };

  const handleConfirm = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Radix Action은 클릭 즉시 닫힌다. 응답이 올 때까지 열어 둔 채 로딩을 보여 준다.
    event.preventDefault();
    void deletePlace(placeId);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>출발지를 삭제할까요?</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>취소</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} isLoading={isDeleting}>
            삭제
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
