import { describe, expect, it } from 'vitest';

import {
  matchStackRoute,
  toStackAction,
  type MatchedStackRoute,
  type VisibleActivity,
} from './stack-routes';

const DEFINITIONS = [
  { name: 'Home', route: '/home' },
  { name: 'MeetingInvite', route: '/meetings/:meetingId/invite' },
  { name: 'MeetingOverview', route: '/meetings' },
  { name: 'MeetingCreateDepartureSearch', route: '/meetings/new/departure/search' },
  { name: 'MeetingCreate', route: '/meetings/new(/:step(/:substep))' },
];

const home: MatchedStackRoute = { name: 'Home', params: {} };
const myPage: MatchedStackRoute = { name: 'MyPage', params: {} };

describe('matchStackRoute', () => {
  it('스택에 등록된 경로면 화면 이름을 돌려준다', () => {
    expect(matchStackRoute('/home', DEFINITIONS)).toEqual({ name: 'Home', params: {} });
  });

  it('경로 변수는 params로 꺼낸다', () => {
    expect(matchStackRoute('/meetings/42/invite', DEFINITIONS)).toEqual({
      name: 'MeetingInvite',
      params: { meetingId: '42' },
    });
  });

  it('쿼리 문자열도 params로 꺼낸다', () => {
    expect(matchStackRoute('/meetings?code=abc', DEFINITIONS)).toEqual({
      name: 'MeetingOverview',
      params: { code: 'abc' },
    });
  });

  it.each([
    ['/meetings/new', {}],
    ['/meetings/new/basic', { step: 'basic' }],
    ['/meetings/new/schedule/dates', { step: 'schedule', substep: 'dates' }],
  ])('약속 만들기 단계는 한 화면의 params로 꺼낸다: %s', (path, params) => {
    expect(matchStackRoute(path, DEFINITIONS)).toEqual({ name: 'MeetingCreate', params });
  });

  it('출발지 검색은 약속 만들기 단계가 아니라 별도 화면이다', () => {
    expect(matchStackRoute('/meetings/new/departure/search', DEFINITIONS)?.name).toBe(
      'MeetingCreateDepartureSearch'
    );
  });

  it('스택에 없는 경로면 null 을 돌려준다', () => {
    expect(matchStackRoute('/i/abc', DEFINITIONS)).toBeNull();
  });
});

describe('toStackAction', () => {
  it('push 면 그대로 push 한다', () => {
    expect(toStackAction([home], myPage, 'push')).toEqual({
      type: 'push',
      name: 'MyPage',
      params: {},
    });
  });

  it('바로 아래 화면으로 replace 하면 한 칸 pop 한다', () => {
    expect(toStackAction([home, myPage], home, 'replace')).toEqual({ type: 'pop', count: 1 });
  });

  it('두 칸 아래 화면으로 replace 하면 그 화면까지 두 칸 pop 한다', () => {
    const search = { name: 'SavedPlaceSearch', params: {} };
    const label = { name: 'SavedPlaceLabel', params: {} };

    expect(toStackAction([home, myPage, search, label], myPage, 'replace')).toEqual({
      type: 'pop',
      count: 2,
    });
  });

  it('같은 화면이 여러 번 쌓여 있으면 가장 가까운 화면까지만 pop 한다', () => {
    expect(toStackAction([home, myPage, home, myPage], home, 'replace')).toEqual({
      type: 'pop',
      count: 1,
    });
  });

  it('맨 위 화면 자신으로 replace 하면 pop 하지 않고 replace 한다', () => {
    expect(toStackAction([home, myPage], myPage, 'replace')).toEqual({
      type: 'replace',
      name: 'MyPage',
      params: {},
      isAnimated: true,
    });
  });

  it('push 는 아래에 같은 화면이 있어도 push 한다', () => {
    expect(toStackAction([home, myPage], home, 'push')).toEqual({
      type: 'push',
      name: 'Home',
      params: {},
    });
  });

  it('아래 화면과 params 가 다르면 replace 한다', () => {
    const overviewA = { name: 'MeetingOverview', params: { code: 'a' } };
    const overviewB = { name: 'MeetingOverview', params: { code: 'b' } };

    expect(toStackAction([overviewA, myPage], overviewB, 'replace')).toEqual({
      type: 'replace',
      name: 'MeetingOverview',
      params: { code: 'b' },
      isAnimated: true,
    });
  });

  describe('tab 이 viewParams 인 현황 화면', () => {
    const scheduleTab = { name: 'MeetingOverview', params: { code: 'a' } };
    const placeTab = { name: 'MeetingOverview', params: { code: 'a', tab: 'place' } };
    const editInfo = { name: 'MeetingInfoEdit', params: { code: 'a' } };

    it('지금 화면에서 tab 만 바꾸면 화면을 새로 만들지 않고 값만 바꾼다', () => {
      expect(toStackAction([home, scheduleTab], placeTab, 'replace', ['tab'])).toEqual({
        type: 'replaceStep',
        params: { code: 'a', tab: 'place' },
      });
    });

    it('장소 탭을 보다가 연 수정 화면에서 tab 없이 현황으로 가면 한 칸 pop 한다', () => {
      expect(toStackAction([home, placeTab, editInfo], scheduleTab, 'replace', ['tab'])).toEqual({
        type: 'pop',
        count: 1,
      });
    });

    it('code 가 다르면 다른 현황으로 보고 replace 한다', () => {
      const other = { name: 'MeetingOverview', params: { code: 'b' } };

      expect(toStackAction([home, placeTab], other, 'replace', ['tab'])).toEqual({
        type: 'replace',
        name: 'MeetingOverview',
        params: { code: 'b' },
        isAnimated: true,
      });
    });
  });

  describe('단계가 viewParams 인 약속 만들기 화면', () => {
    const viewParams = ['step', 'substep'];
    const toStep = (step: string): MatchedStackRoute => ({
      name: 'MeetingCreate',
      params: { step },
    });
    const wizard: VisibleActivity = {
      ...toStep('cover'),
      previousSteps: [{ step: 'basic' }, { step: 'time-range' }],
    };

    it('다음 단계로 push 하면 화면을 새로 만들지 않고 단계를 쌓는다', () => {
      expect(toStackAction([home, wizard], toStep('created'), 'push', viewParams)).toEqual({
        type: 'pushStep',
        params: { step: 'created' },
      });
    });

    it('지나온 단계로 replace 하면 그 단계까지 되돌린다', () => {
      expect(toStackAction([home, wizard], toStep('time-range'), 'replace', viewParams)).toEqual({
        type: 'popStep',
        count: 1,
      });
      expect(toStackAction([home, wizard], toStep('basic'), 'replace', viewParams)).toEqual({
        type: 'popStep',
        count: 2,
      });
    });

    it('지나온 적 없는 단계로 replace 하면 갈아끼운다 — 새로고침하면 기록이 없다', () => {
      expect(toStackAction([toStep('cover')], toStep('time-range'), 'replace', viewParams)).toEqual(
        {
          type: 'replaceStep',
          params: { step: 'time-range' },
        }
      );
    });

    it('이미 그 단계면 아무것도 하지 않는다 — 버튼을 연달아 눌러도 화면이 쌓이지 않는다', () => {
      expect(toStackAction([home, wizard], toStep('cover'), 'push', viewParams)).toEqual({
        type: 'none',
      });
    });
  });

  it('아래 화면이 없으면 전환 효과 없이 replace 한다', () => {
    expect(toStackAction([myPage], home, 'replace')).toEqual({
      type: 'replace',
      name: 'Home',
      params: {},
      isAnimated: false,
    });
  });
});
