'use client';

import * as React from 'react';

import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { CTASection } from '@/shared/ui/cta-section';
import { Icon, type IconName } from '@/shared/ui/icon';
import { InputField } from '@/shared/ui/input';

import {
  SAVED_PLACE_CHIP_LABEL,
  toSavedPlaceLabel,
  type SavedPlaceChip,
  type SavedPlaceLabel,
} from '../model/saved-place-label';

interface ChipOption {
  chip: SavedPlaceChip;
  icon: IconName;
  selectedIcon: IconName;
}

const CHIP_OPTIONS: ChipOption[] = [
  { chip: 'HOME', icon: 'place-home-gray', selectedIcon: 'place-home' },
  { chip: 'WORK', icon: 'place-work-gray', selectedIcon: 'place-work' },
  { chip: 'OTHER', icon: 'place-other-gray', selectedIcon: 'place-other' },
];

export interface SavedPlaceLabelFormProps {
  /** 이름을 붙일 출발지의 주소. */
  address: string;
  /** 수정할 때 처음 보여 줄 값. 이 값과 같으면 저장할 수 없다. 없으면 아무 칩도 고르지 않은 상태다. */
  initialLabel?: SavedPlaceLabel;
  isSaving: boolean;
  onSubmit: (label: SavedPlaceLabel) => void;
}

/** 출발지 이름 고르기 (Figma `89:3894`). 저장 가능 여부는 `toSavedPlaceLabel`이 판단한다. */
export function SavedPlaceLabelForm({
  address,
  initialLabel,
  isSaving,
  onSubmit,
}: SavedPlaceLabelFormProps): React.JSX.Element {
  const [chip, setChip] = React.useState<SavedPlaceChip | null>(initialLabel?.category ?? null);
  const [customName, setCustomName] = React.useState(
    initialLabel?.category === 'OTHER' ? initialLabel.alias : ''
  );
  const label = toSavedPlaceLabel({ chip, customName });
  const isChanged =
    label?.alias !== initialLabel?.alias || label?.category !== initialLabel?.category;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (label && isChanged) {
      onSubmit(label);
    }
  };

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit}>
      <div className="flex flex-1 flex-col gap-4 px-5">
        <div className="flex min-h-[62px] items-center gap-4 rounded-10 bg-neutral-10 px-4 py-3.5">
          <Icon name="place-other-gray" size={28} className="shrink-0" />
          <p className="min-w-0 flex-1 text-bold-14 text-neutral-600">{address}</p>
        </div>

        <div role="radiogroup" aria-label="출발지 종류" className="flex gap-2">
          {CHIP_OPTIONS.map((option) => {
            const isSelected = option.chip === chip;

            return (
              <button
                key={option.chip}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setChip(option.chip)}
                className={cn(
                  'flex items-center gap-2.5 rounded-8 border py-3 pr-[18px] pl-4 text-medium-14 outline-none focus-visible:ring-3 focus-visible:ring-accessible-300',
                  isSelected
                    ? 'border-accessible-400 bg-accessible-50 text-accessible-600'
                    : 'border-neutral-50 bg-neutral-0 text-neutral-400'
                )}
              >
                <Icon name={isSelected ? option.selectedIcon : option.icon} size={20} />
                {SAVED_PLACE_CHIP_LABEL[option.chip]}
              </button>
            );
          })}
        </div>

        {chip === 'OTHER' && (
          <InputField
            label="출발지 이름"
            value={customName}
            onChange={(event) => setCustomName(event.target.value)}
            // 수정 화면은 입력칸이 처음부터 보인다. 화면이 들어오는 중에 포커스하면 iOS가 화면을 밀어 올린다.
            autoFocus={initialLabel?.category !== 'OTHER'}
          />
        )}
      </div>

      <CTASection
        primaryAction={
          <Button type="submit" fullWidth disabled={!label || !isChanged} isLoading={isSaving}>
            저장
          </Button>
        }
      />
    </form>
  );
}
