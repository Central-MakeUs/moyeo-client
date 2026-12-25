'use client';

import * as React from 'react';

import { SavedPlaceList, type SavedPlace } from '@/entities/place';
import { DeleteSavedPlaceDialog } from '@/features/saved-place/delete-saved-place';
import { useAppRouter } from '@/shared/lib/navigation';
import { IconButton } from '@/shared/ui/icon-button';

import { SavedPlaceMenuDrawer } from './saved-place-menu-drawer';

/**
 * 시트가 닫히는 데 걸리는 시간(vaul 기본 전환 0.5s). 밖에서 `open`을 내려 닫으면 vaul의
 * `onAnimationEnd`가 오지 않아 시간을 직접 잰다.
 */
const MENU_CLOSE_MS = 500;

const editPath = (placeId: number) => `/mypage/departure/edit?placeId=${placeId}`;

type OpenOverlay = 'menu' | 'closing-menu' | 'delete-dialog';

export interface EditableSavedPlaceListProps {
  places: SavedPlace[];
}

/** 카드마다 더보기 메뉴가 있는 저장된 출발지 목록 (Figma `95:4166`). */
export function EditableSavedPlaceList({ places }: EditableSavedPlaceListProps): React.JSX.Element {
  const router = useAppRouter();
  const [targetId, setTargetId] = React.useState<number | null>(null);
  const [overlay, setOverlay] = React.useState<OpenOverlay | null>(null);

  /**
   * 시트가 사라진 뒤에 확인창을 연다. 둘을 겹쳐 띄우면 스크롤 잠금과 포커스 트랩이 서로를
   * 덮어써 배경이 잠긴 채로 남는다.
   */
  React.useEffect(() => {
    if (overlay !== 'closing-menu') {
      return;
    }

    const timer = window.setTimeout(() => setOverlay('delete-dialog'), MENU_CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [overlay]);

  const openMenu = (place: SavedPlace) => {
    setTargetId(place.id);
    setOverlay('menu');
  };

  const handleEdit = () => {
    setOverlay(null);
    if (targetId !== null) {
      router.push(editPath(targetId));
    }
  };

  return (
    <>
      <SavedPlaceList
        places={places}
        renderTrailing={(place) => (
          <IconButton
            icon="kebab"
            iconSize={20}
            aria-label={`${place.alias} 더보기`}
            // 보이는 크기는 닉네임 편집 버튼과 맞추고, 누르는 영역만 after로 넓힌다.
            className="relative -my-0.5 -mr-1.5 self-start p-0.5 text-neutral-400 after:absolute after:-inset-2"
            onClick={() => openMenu(place)}
          />
        )}
      />
      <SavedPlaceMenuDrawer
        open={overlay === 'menu'}
        onOpenChange={(open) => setOverlay(open ? 'menu' : null)}
        onEdit={handleEdit}
        onDelete={() => setOverlay('closing-menu')}
      />
      {targetId !== null && (
        <DeleteSavedPlaceDialog
          placeId={targetId}
          open={overlay === 'delete-dialog'}
          onOpenChange={(open) => setOverlay(open ? 'delete-dialog' : null)}
        />
      )}
    </>
  );
}
