'use client';

import dynamic from 'next/dynamic';

// history-sync가 첫 화면을 window.location에서 정하므로 서버에서 그리지 않는다.
// 앱 화면은 서버 기능을 쓰지 않는다(docs/work/INFRA-261219-stackflow-spike/decision.md 1부).
const AppStack = dynamic(() => import('@/_app/stack').then((stack) => stack.AppStack), {
  ssr: false,
});

export default function StackPage() {
  return <AppStack />;
}
