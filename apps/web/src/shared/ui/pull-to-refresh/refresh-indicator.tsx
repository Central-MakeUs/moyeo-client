import { cn } from '@/shared/lib/cn';

const TONE_CLASS = {
  neutral: { track: 'stroke-neutral-20', range: 'stroke-neutral-70' },
  onImage: { track: 'stroke-neutral-0/20', range: 'stroke-neutral-0' },
} as const;

export interface RefreshIndicatorProps {
  /** 당긴 비율(0~1). 이만큼 원이 채워진다. */
  progress: number;
  isRefreshing: boolean;
  /** 사진 위에 그리면 `onImage`. */
  tone?: keyof typeof TONE_CLASS;
}

/**
 * 당긴 만큼 채워지고, 새로고침 중에는 길이가 늘었다 줄며 도는 원.
 * 크기·두께·움직임은 당근 SEED Design의 ProgressCircle(24)을 따른다.
 */
export function RefreshIndicator({
  progress,
  isRefreshing,
  tone = 'neutral',
}: RefreshIndicatorProps) {
  const circleProps = { cx: 12, cy: 12, r: 10.5, fill: 'none', strokeWidth: 3 };

  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-slot="refresh-indicator"
      className={cn(
        'size-6 shrink-0',
        isRefreshing && 'animate-refresh-rotate motion-reduce:animate-pulse'
      )}
      style={{ opacity: progress }}
    >
      <circle {...circleProps} className={TONE_CLASS[tone].track} />
      {/* pathLength를 100으로 두면 dasharray가 채운 비율(%)이 된다. */}
      <circle
        {...circleProps}
        pathLength={100}
        strokeLinecap="round"
        strokeDasharray={`${progress * 100} 200`}
        transform="rotate(-90 12 12)"
        className={cn(
          TONE_CLASS[tone].range,
          isRefreshing && 'animate-refresh-arc motion-reduce:animate-none'
        )}
      />
    </svg>
  );
}
