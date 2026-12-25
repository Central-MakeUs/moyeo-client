'use client';

import * as React from 'react';

import { type Result } from '@/shared/api';
import { useBackHandler } from '@/shared/lib/back-handler';
import { useStackScreen } from '@/shared/lib/navigation';
import { SearchField } from '@/shared/ui';
import { Button } from '@/shared/ui/button';
import { IconButton } from '@/shared/ui/icon-button';
import { Skeleton } from '@/shared/ui/skeleton';
import { TopAppBar } from '@/shared/ui/top-app-bar';

import type { DepartureDraft } from '../model/departure-draft';
import { toPlaceLabel } from '../model/to-place-label';
import { usePlaceSearch } from '../model/use-place-search';

const SEARCH_IDLE = '서울·경기 내 출발지를 검색해주세요';
const SEARCH_EMPTY = '에 대한 검색 결과가 없어요';
const SEARCH_ERROR = '검색 결과를 불러오지 못했어요';

export interface PlaceSearchViewProps {
  /** Access Token이 없는 게스트 검색에 사용하는 모임 초대 코드. */
  inviteCode?: string;
  /**
   * 장소를 고르면 호출된다. 호출부가 draft 반영과 복귀를 담당한다.
   * 두 번째 인자는 원본 검색 결과다. 서버에 검색 결과 그대로 보내야 하는 호출부(저장된 출발지)가 쓴다.
   */
  onSelect: (place: DepartureDraft, result: Result) => void;
  /** 선택 없이 뒤로가기. */
  onBack: () => void;
  /** 검색어가 비어 있을 때 기본 안내 문구 대신 보여 줄 내용. */
  idleContent?: React.ReactNode;
}

export function PlaceSearchView({
  inviteCode,
  onSelect,
  onBack,
  idleContent,
}: PlaceSearchViewProps): React.JSX.Element {
  const [inputValue, setInputValue] = React.useState('');
  const search = usePlaceSearch(inputValue, inviteCode);
  const screen = useStackScreen();
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  // 스택 화면은 들어오는 전환이 끝난 뒤에 포커스한다. 전환 중에 포커스하면 iOS가 움직이는
  // 화면을 밀어 올려 아래 화면들이 비쳐 보인다. Next 라우트 화면은 지금처럼 autoFocus로 둔다.
  const shouldFocusAfterEnter = screen.isInStack && screen.hasEntered;
  React.useEffect(() => {
    if (shouldFocusAfterEnter) {
      searchInputRef.current?.focus();
    }
  }, [shouldFocusAfterEnter]);

  // 네이티브 뒤로가기도 아래 Escape·상단 버튼과 같은 곳으로 보낸다. 검색은 진입점마다
  // 닫는 방법이 다르므로(모달은 되감기, 독립 페이지는 목적지 지정) 호출부의 `onBack`을 그대로 쓴다.
  useBackHandler(() => {
    onBack();
    return true;
  });

  const isShowingPreviousResults = search.isDebouncing || search.query.isPlaceholderData;

  const resultCountMessage =
    search.query.isSuccess && !isShowingPreviousResults
      ? `${search.results.length}개의 검색 결과가 있습니다.`
      : '';

  const selectPlace = (place: Result) => {
    onSelect(
      {
        name: toPlaceLabel(place),
        address: place.address ?? '',
        latitude: place.latitude,
        longitude: place.longitude,
      },
      place
    );
  };

  return (
    <div
      className="flex h-dvh flex-col"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) onBack();
      }}
    >
      <TopAppBar
        className="shrink-0"
        leading={<IconButton icon="chevron-left" aria-label="뒤로가기" onClick={onBack} />}
      />

      <div className="relative flex min-h-0 flex-1 flex-col gap-8 px-5 pb-10">
        <form
          role="search"
          className="sticky top-0 h-fit w-full"
          onSubmit={(event) => event.preventDefault()}
        >
          <SearchField
            ref={searchInputRef}
            aria-label="출발지 검색"
            autoFocus={!screen.isInStack}
            placeholder="서울·경기 내 출발지를 검색해주세요"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            onClear={() => setInputValue('')}
          />
          {(search.isDebouncing || search.query.isFetching) && (
            <span className="sr-only" role="status">
              검색 중...
            </span>
          )}
        </form>

        {/* relative가 없으면 아래 sr-only 문구(absolute)가 이 영역에 가려지지 않고 페이지 높이를 늘린다. */}
        <div className="relative w-full flex-1 overflow-y-auto" aria-busy={search.query.isFetching}>
          {search.isIdle && (idleContent ?? <SearchMessage>{SEARCH_IDLE}</SearchMessage>)}

          {!search.isIdle && search.query.isLoading && <SearchResultSkeleton />}

          {!search.isIdle && search.query.isError && (
            <SearchError onRetry={() => void search.query.refetch()} />
          )}

          {!search.isIdle &&
            !search.query.isLoading &&
            !search.query.isError &&
            search.results.length === 0 && (
              <SearchMessage>
                ‘{search.searchQuery}’{SEARCH_EMPTY}
              </SearchMessage>
            )}

          {!search.isIdle && search.results.length > 0 && (
            <SearchedPlaceList
              places={search.results}
              onSelect={selectPlace}
              isStale={isShowingPreviousResults}
            />
          )}

          <p className="sr-only" aria-live="polite">
            {resultCountMessage}
          </p>
        </div>
      </div>
    </div>
  );
}

interface SearchedPlaceListProps {
  places: Result[];
  onSelect: (place: Result) => void;
  isStale: boolean;
}

function SearchedPlaceList({ places, onSelect, isStale }: SearchedPlaceListProps) {
  return (
    <section
      aria-label="검색 결과"
      className={isStale ? 'pointer-events-none opacity-50 transition-opacity' : undefined}
    >
      <ul className="flex flex-col">
        {places.map((place) => {
          const label = toPlaceLabel(place);

          return (
            <li key={`${place.address}-${label}`}>
              <button
                type="button"
                disabled={isStale}
                onClick={() => onSelect(place)}
                className="group flex w-full items-center px-6 py-3 text-left outline-none hover:bg-accessible-50 focus-visible:ring-accessible-300 disabled:cursor-wait"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="group-[]:focus-visible:text-primary truncate text-semibold-14 text-neutral-800 group-hover:text-primary">
                    {label}
                  </span>
                  <span className="truncate text-semibold-14 text-neutral-400">
                    {place.address}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function SearchMessage({ children }: React.PropsWithChildren) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-12 bg-neutral-10 py-10">
      <p className="text-medium-14 text-neutral-500">{children}</p>
    </div>
  );
}

function SearchResultSkeleton() {
  return (
    <div role="status" aria-label="검색 결과를 불러오고 있어요" className="flex flex-col gap-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <Skeleton key={index} className="h-16 w-full" />
      ))}
    </div>
  );
}

function SearchError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-12 bg-neutral-10 py-10">
      <p className="text-medium-14 text-neutral-500">{SEARCH_ERROR}</p>
      <Button type="button" variant="outline" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  );
}
