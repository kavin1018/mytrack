import { useState } from 'react';
import dayjs from 'dayjs';
import { Box, Button } from '@mui/material';
import StaticDatePicker from './StaticDatePicker';
import { HighlightDate } from '@mmhe/client/components/StaticDatePicker/types';
import { sortItem } from '@mmhe/client/components/StaticDatePicker/utils';
import { DateRange, PickerStatus } from '@mmhe/client/components/DateRangePicker/types';

type Dates = {
  start: Date | null;
  end: Date | null;
};

export type Props = {
  value?: DateRange;
  highlights?: HighlightDate[];
  readonly?: boolean;
  disableBefore?: Date | null;
  disableAfter?: Date | null;
  disableConfirm?: boolean;
  onCloseModal?: () => any;
  onChange?: (date: DateRange) => any;
  disableVariants?: string[];
};

const PopoverContent: React.FC<Props> = props => {
  const {
    value = null,
    highlights = [],
    readonly = false,
    disableBefore = null,
    disableAfter = null,
    disableConfirm = false,
    onCloseModal = () => {},
    onChange = () => {},
    disableVariants = [],
  } = props;

  const [dates, setDates] = useState<Dates>(
    value === null
      ? { start: null, end: null }
      : value[1]
      ? { start: value[0], end: value[1] }
      : { start: value[0], end: null }
  );
  const [status, setStatus] = useState<PickerStatus>(
    !value ? 'no_date' : value[1] ? 'picked_2' : 'picked_1'
  );

  const handleDateClick = (date: Date | null) => {
    if (status === 'no_date') {
      const convertedDate = dayjs(date).startOf('d').toDate();
      setDates({ start: convertedDate, end: null });
      setStatus('picked_1');
    } else if (status === 'picked_1') {
      setDates(prev => {
        const sortedDates = sortItem([prev.start, date]);
        const startDate = dayjs(sortedDates[0]).startOf('d').toDate();
        const endDate = dayjs(sortedDates[1]).endOf('d').toDate();

        if (disableConfirm) {
          onChange?.([startDate, endDate]);
        }

        return {
          start: startDate,
          end: endDate,
        };
      });
      setStatus('picked_2');
      if (disableConfirm) {
        onCloseModal?.();
      }
    } else {
      const convertedDate = dayjs(date).startOf('d').toDate();
      setDates({ start: convertedDate, end: null });
      setStatus('picked_1');
    }
  };

  const handleClearSelection = () => {
    onChange?.(null);
    onCloseModal?.();
  };

  const handleConfirmClick = () => {
    onChange?.([dates.start as Date, dates.end as Date | null]);
    onCloseModal?.();
  };

  const selectedDates =
    status === 'no_date'
      ? null
      : status === 'picked_1'
      ? [dates.start as Date]
      : [dates.start as Date, dates.end as Date];

  return (
    <Box p={1}>
      <StaticDatePicker
        dates={selectedDates}
        onDateClick={handleDateClick}
        highlights={highlights}
        readonly={readonly}
        disableBefore={disableBefore}
        disableAfter={disableAfter}
        disableVariants={disableVariants}
      />
      {!disableConfirm && (
        <Box display="flex" justifyContent="flex-end" mt={1}>
          {/* <Button onClick={handleClearSelection}>Reset</Button> */}
          <Button
            // sx={{ color: '#ffffff' }}
            onClick={handleConfirmClick}
            color="primary"
            variant="contained"
            disabled={status === 'no_date'}
          >
            Confirm
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default PopoverContent;
