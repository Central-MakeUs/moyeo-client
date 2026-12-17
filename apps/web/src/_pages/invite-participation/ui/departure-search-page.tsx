'use client';

import type * as React from 'react';
import { useEffect } from 'react';

import { useRouter } from 'next/navigation';

import { PlaceSearchView, SavedPlacePicker, type DepartureDraft } from '@/entities/place';
import {
  isDraftUsableFor,
  participationEntryPath,
  useParticipationDraft,
} from '@/features/meeting/invite-participation';

export interface DepartureSearchPageProps {
  inviteToken: string;
}

/**
 * 참여자가 출발지를 검색해 고르는 화면. 고르면 초안에 담고 출발지 화면으로 돌아간다.
 */
export function DepartureSearchPage({ inviteToken }: DepartureSearchPageProps): React.JSX.Element {
  const router = useRouter();
  const identity = useParticipationDraft((state) => state.identity);
  const setDeparture = useParticipationDraft((state) => state.setDeparture);
  const isDraftUsable = isDraftUsableFor(identity, inviteToken);
  const departurePath = `/i/${inviteToken}/respond/departure`;

  useEffect(() => {
    if (!isDraftUsable) {
      router.replace(participationEntryPath(inviteToken, 'guest'));
    }
  }, [isDraftUsable, inviteToken, router]);

  const selectDeparture = (place: DepartureDraft) => {
    setDeparture(place);
    router.push(departurePath);
  };

  return (
    <PlaceSearchView
      inviteCode={inviteToken}
      onBack={() => router.push(departurePath)}
      onSelect={selectDeparture}
      // 로그인 여부가 아니라 참여 신원으로 가른다. 로그인한 채 게스트로 참여할 수도 있다.
      idleContent={
        identity?.kind === 'member' ? <SavedPlacePicker onSelect={selectDeparture} /> : undefined
      }
    />
  );
}
