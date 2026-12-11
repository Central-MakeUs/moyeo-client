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
  /** 고른 검색 결과의 주소. */
  address: string;
  isSaving: boolean;
  onSubmit: (label: SavedPlaceLabel) => void;
}

/** 출발지 이름 고르기 (Figma `89:3894`). 저장 가능 여부는 `toSavedPlaceLabel`이 판단한다. */
export function SavedPlaceLabelForm({
  address,
  isSaving,
  onSubmit,
}: SavedPlaceLabelFormProps): React.JSX.Element {
  const [chip, setChip] = React.useState<SavedPlaceChip | null>(null);
  const [customName, setCustomName] = React.useState('');
  const label = toSavedPlaceLabel({ chip, customName });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (label) {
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
            autoFocus
          />
        )}
      </div>

      <CTASection
        primaryAction={
          <Button type="submit" fullWidth disabled={!label} isLoading={isSaving}>
            저장
          </Button>
        }
      />
    </form>
  );
}
