'use client';

import * as React from 'react';

import { useCreateMeetingDraft } from '../model/create-meeting-draft';
import { PlaceSearchView, SavedPlacePicker, type DepartureDraft } from '@/entities/place';

export interface DepartureSearchRouteProps {
  /** 검색을 닫고 출발지 화면으로 돌아간다. 뒤로가기와 장소 선택이 함께 쓴다. */
  onClose: () => void;
}

/** 출발지 검색. 고른 장소를 초안에 담고 닫는다. */
export function DepartureSearchRoute({ onClose }: DepartureSearchRouteProps): React.JSX.Element {
  const setDeparture = useCreateMeetingDraft((s) => s.setDeparture);

  const selectDeparture = (place: DepartureDraft) => {
    // 이동수단은 독립 필드라 출발지를 바꿔도 그대로 유지된다.
    setDeparture(place);
    onClose();
  };

  return (
    <PlaceSearchView
      onBack={onClose}
      onSelect={selectDeparture}
      idleContent={<SavedPlacePicker onSelect={selectDeparture} />}
    />
  );
}
