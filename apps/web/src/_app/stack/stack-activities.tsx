'use client';

import type * as React from 'react';

import { HomePage } from '@/_pages/home';
import { PrivacyPage, TermsPage } from '@/_pages/legal';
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
  NotFound: NotFoundActivity,
} satisfies Record<StackActivityName, () => React.JSX.Element>;
