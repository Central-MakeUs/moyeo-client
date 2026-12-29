'use client';

import * as React from 'react';

import {
  Button,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  InputButton,
  NumberPicker,
} from '@/shared/ui';

import { MAX_PARTICIPANTS, MIN_PARTICIPANTS } from '../model/constants';

export interface ParticipantCountFieldProps {
  /** 아직 고르지 않았으면 null. */
  value: number | null;
  onChange: (count: number) => void;
  /** 고를 수 있는 가장 적은 인원. 이미 참여한 사람 수보다 적게 줄일 수 없을 때 쓴다. */
  min?: number;
  disabled?: boolean;
}

/** 참여 인원수 입력. 누르면 휠로 고르는 Drawer가 뜨고 `선택`을 눌러야 값이 바뀐다. */
export function ParticipantCountField({
  value,
  onChange,
  min = MIN_PARTICIPANTS,
  disabled = false,
}: ParticipantCountFieldProps): React.JSX.Element {
  const [isOpen, setOpen] = React.useState(false);
  const [pickerValue, setPickerValue] = React.useState(value ?? min);

  const handleOpen = () => {
    setPickerValue(Math.max(value ?? min, min));
    setOpen(true);
  };

  const handleConfirm = () => {
    onChange(pickerValue);
    setOpen(false);
  };

  return (
    <>
      <InputButton
        label="참여 인원수"
        placeholder="약속 인원수를 선택해주세요"
        value={value ? `${value}명` : undefined}
        disabled={disabled}
        onClick={handleOpen}
      />

      <Drawer open={isOpen} onOpenChange={setOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>참여 인원 선택</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <NumberPicker
              value={pickerValue}
              onChange={setPickerValue}
              min={min}
              max={MAX_PARTICIPANTS}
              suffix="명"
            />
          </DrawerBody>
          <DrawerFooter>
            <Button fullWidth onClick={handleConfirm}>
              선택
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}
