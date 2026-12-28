'use client';

import * as React from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import {
  getGetInvitationQueryKey,
  getGetMeetingViewQueryKey,
  getGetMyMeetingsQueryKey,
  updateMeetingInfo,
} from '@/shared/api';
import { toast } from '@/shared/ui';
import { useToastOnLeave } from '@/shared/ui/toast';

import type { MeetingInfoForm } from '../model/meeting-info-form';
import { toUpdateMeetingRequest } from '../model/to-update-meeting-request';

const SUCCESS_MESSAGE = '약속 정보가 수정되었어요';
const ERROR_TOAST_ID = 'update-meeting-info-failed';
const ERROR_MESSAGE = '약속 정보를 수정하지 못했어요. 잠시 후 다시 시도해주세요';
const CAPACITY_ERROR_MESSAGE = '지금은 참여 인원을 변경할 수 없어요';

/** 인원 변경이 잠김(최종 확정) · 고른 인원보다 많은 사람이 이미 참여함. */
const CAPACITY_ERROR_CODES: readonly string[] = [
  'MEETING_CAPACITY_UPDATE_LOCKED',
  'MEETING_CAPACITY_BELOW_PARTICIPANT_COUNT',
];

function isCapacityError(error: unknown): boolean {
  if (!isAxiosError<{ code?: string }>(error)) {
    return false;
  }
  const code = error.response?.data?.code;
  return code !== undefined && CAPACITY_ERROR_CODES.includes(code);
}

export interface UseUpdateMeetingInfoParams {
  /** 현황 응답이 아직 오지 않았으면 `undefined`. 이때 저장하면 아무것도 하지 않는다. */
  meetingId: number | undefined;
  /** 저장한 뒤 다시 읽을 조회들의 초대 코드. */
  inviteCode: string;
  onSaved: () => void;
}

export interface UseUpdateMeetingInfoResult {
  /** 바뀐 항목만 보낸다. 진행 중에 다시 부르면 무시한다. */
  save: (saved: MeetingInfoForm, edited: MeetingInfoForm) => Promise<void>;
  isSaving: boolean;
}

/** 주최자가 약속 정보를 수정한다(VIEW-02). 실패하면 알리기만 하고 입력은 호출부에 남는다. */
export function useUpdateMeetingInfo({
  meetingId,
  inviteCode,
  onSaved,
}: UseUpdateMeetingInfoParams): UseUpdateMeetingInfoResult {
  const queryClient = useQueryClient();
  const showToastOnLeave = useToastOnLeave();
  const [isSaving, setSaving] = React.useState(false);
  const isSavingRef = React.useRef(false);

  const save = async (saved: MeetingInfoForm, edited: MeetingInfoForm) => {
    const request = toUpdateMeetingRequest(saved, edited);

    if (meetingId === undefined || request === null || isSavingRef.current) {
      return;
    }

    isSavingRef.current = true;
    setSaving(true);

    try {
      await updateMeetingInfo(meetingId, request, edited.coverImage);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetMeetingViewQueryKey(inviteCode) }),
        queryClient.invalidateQueries({ queryKey: getGetInvitationQueryKey(inviteCode) }),
        queryClient.invalidateQueries({ queryKey: getGetMyMeetingsQueryKey() }),
      ]);

      showToastOnLeave(SUCCESS_MESSAGE);
      onSaved();
    } catch (error) {
      if (isCapacityError(error)) {
        toast.add({ id: ERROR_TOAST_ID, description: CAPACITY_ERROR_MESSAGE });
        // 화면을 보는 사이 확정됐거나 참여 인원이 늘어난 것이다. 인원 칸이 지금 상태를 따르게 한다.
        await queryClient.invalidateQueries({ queryKey: getGetMeetingViewQueryKey(inviteCode) });
        return;
      }
      toast.add({ id: ERROR_TOAST_ID, description: ERROR_MESSAGE });
    } finally {
      isSavingRef.current = false;
      setSaving(false);
    }
  };

  return { save, isSaving };
}
