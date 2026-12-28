'use client';

import type * as React from 'react';

import { HomePage } from '@/_pages/home';
import { PrivacyPage, TermsPage } from '@/_pages/legal';
import { MeetingConfirmedPage } from '@/_pages/meeting-confirmed';
import {
  CreateMeetingDepartureSearchPage,
  CreateMeetingPage,
  MeetingInvitePage,
} from '@/_pages/meeting-create';
import { EditMeetingInfoPage } from '@/_pages/meeting-edit-info';
import {
  EditDeparturePage,
  EditDepartureSearchPage,
  EditSchedulePage,
} from '@/_pages/meeting-edit-response';
import { MeetingOverviewPage } from '@/_pages/meeting-overview';
import { MyPage } from '@/_pages/mypage';
import { NotFoundPage } from '@/_pages/not-found';
import { SavedPlaceLabelPage, SavedPlaceSearchPage } from '@/_pages/saved-place-add';
import { SavedPlaceEditPage } from '@/_pages/saved-place-edit';
import { WithdrawPage } from '@/_pages/withdraw';

import type { StackActivityName } from './stack-config';
import { StackScreen } from './stack-screen';

// activity = 스택에 올라가는 화면 한 장. 화면 코드는 _pages에 두고, 여기서는 틀과 가드만 씌운다.

function HomeActivity(): React.JSX.Element {
  return (
    <StackScreen isProtected>
      <HomePage />
    </StackScreen>
  );
}

function MyPageActivity(): React.JSX.Element {
  return (
    <StackScreen isProtected>
      <MyPage />
    </StackScreen>
  );
}

function SavedPlaceSearchActivity(): React.JSX.Element {
  return (
    <StackScreen isProtected>
      <SavedPlaceSearchPage />
    </StackScreen>
  );
}

function SavedPlaceLabelActivity(): React.JSX.Element {
  return (
    <StackScreen isProtected>
      <SavedPlaceLabelPage />
    </StackScreen>
  );
}

function SavedPlaceEditActivity(): React.JSX.Element {
  return (
    <StackScreen isProtected>
      <SavedPlaceEditPage />
    </StackScreen>
  );
}

function WithdrawActivity(): React.JSX.Element {
  return (
    <StackScreen isProtected>
      <WithdrawPage />
    </StackScreen>
  );
}

// 약관·방침은 로그인 없이도 연다(스토어·로그인 화면에서 링크한다).
function PrivacyActivity(): React.JSX.Element {
  return (
    <StackScreen>
      <PrivacyPage />
    </StackScreen>
  );
}

function TermsActivity(): React.JSX.Element {
  return (
    <StackScreen>
      <TermsPage />
    </StackScreen>
  );
}

// 약속 현황과 응답 수정은 로그인하지 않은 게스트도 쓴다. 가드를 씌우지 않는다.
function MeetingOverviewActivity(): React.JSX.Element {
  return (
    <StackScreen>
      <MeetingOverviewPage />
    </StackScreen>
  );
}

function MeetingConfirmedActivity(): React.JSX.Element {
  return (
    <StackScreen>
      <MeetingConfirmedPage />
    </StackScreen>
  );
}

function MeetingInfoEditActivity(): React.JSX.Element {
  return (
    <StackScreen>
      <EditMeetingInfoPage />
    </StackScreen>
  );
}

function MeetingScheduleEditActivity(): React.JSX.Element {
  return (
    <StackScreen>
      <EditSchedulePage />
    </StackScreen>
  );
}

function MeetingDepartureEditActivity(): React.JSX.Element {
  return (
    <StackScreen>
      <EditDeparturePage />
    </StackScreen>
  );
}

function MeetingDepartureSearchActivity(): React.JSX.Element {
  return (
    <StackScreen>
      <EditDepartureSearchPage />
    </StackScreen>
  );
}

// 약속을 막 만든 주최자만 온다.
function MeetingInviteActivity(): React.JSX.Element {
  return (
    <StackScreen isProtected>
      <MeetingInvitePage />
    </StackScreen>
  );
}

function MeetingCreateActivity(): React.JSX.Element {
  return (
    <StackScreen isProtected>
      <CreateMeetingPage />
    </StackScreen>
  );
}

function MeetingCreateDepartureSearchActivity(): React.JSX.Element {
  return (
    <StackScreen isProtected>
      <CreateMeetingDepartureSearchPage />
    </StackScreen>
  );
}

function NotFoundActivity(): React.JSX.Element {
  return (
    <StackScreen>
      <NotFoundPage />
    </StackScreen>
  );
}

export const STACK_ACTIVITIES = {
  Home: HomeActivity,
  MyPage: MyPageActivity,
  SavedPlaceSearch: SavedPlaceSearchActivity,
  SavedPlaceLabel: SavedPlaceLabelActivity,
  SavedPlaceEdit: SavedPlaceEditActivity,
  Withdraw: WithdrawActivity,
  Privacy: PrivacyActivity,
  Terms: TermsActivity,
  MeetingOverview: MeetingOverviewActivity,
  MeetingConfirmed: MeetingConfirmedActivity,
  MeetingInfoEdit: MeetingInfoEditActivity,
  MeetingScheduleEdit: MeetingScheduleEditActivity,
  MeetingDepartureEdit: MeetingDepartureEditActivity,
  MeetingDepartureSearch: MeetingDepartureSearchActivity,
  MeetingInvite: MeetingInviteActivity,
  MeetingCreate: MeetingCreateActivity,
  MeetingCreateDepartureSearch: MeetingCreateDepartureSearchActivity,
  NotFound: NotFoundActivity,
} satisfies Record<StackActivityName, () => React.JSX.Element>;
