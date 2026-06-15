import dayjs from 'dayjs';
import { useState, useCallback, useMemo, useEffect } from 'react';
import { alpha } from '@mui/material/styles';
import {
  Box,
  Typography,
  Button,
  NativeSelect,
  FormControl,
  Tooltip,
} from '@mui/material';
import KeyboardArrowLeft from '@mui/icons-material/KeyboardArrowLeft';
import KeyboardArrowRight from '@mui/icons-material/KeyboardArrowRight';
import { HighlightDate } from '@mmhe/client/components/DatePicker/types';

import {
  getDatesInArray,
  getIsToday,
  getIsSameDate,
  getIsSameMonth,
  getIsBefore,
  getIsAfter,
  getIsBetween,
  getMonthList,
  getYearList,
  getHighlight,
  getIsDate,
} from '@mmhe/client/components/DatePicker/utils';
import { makeStyles } from '@mmhe/client/hooks/makeStyles';
import type { SxProps } from '@mui/system';
import type { Theme } from '@mui/material/styles';
// import { DISABLED_GREY } from '@contexts/theme/context';

const DATE_FORMAT = 'YYYY-MM-DD';
const MONTH_FORMAT = 'YYYY-MM';
const DATE_BUTTON_SIZE = 40;
const DISABLED_GREY = '#7b7a7a';

export type Props = {
  dates?: Date[] | null;
  onDateClick?: (d: Date | null) => any;
  highlights?: HighlightDate[];
  readonly?: boolean;
  disableBefore?: Date | null;
  disableAfter?: Date | null;
  /**
   * Use `useCallback` to wrap this function. When user change period
   * this will be called. Can be used to update highlights.
   * */
  onPeriodChange?: (d: Date) => any;
  /** Set default period */
  defaultPeriod?: Date;
  /**
   * Indicates whether the calendar starts from Sunday or Monday.
   */
  startDayOfWeek?: 'sunday' | 'monday';
  disableVariants?: string[];
};

const yearList = getYearList();
const monthList = getMonthList();

const useStyles = makeStyles(theme => ({
  root: {
    maxWidth: 7 * DATE_BUTTON_SIZE,
    borderRadius: theme.shape.borderRadius,
  },
  headerWrapper: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weekNameWrapper: {
    marginTop: '10px',
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekName: {
    display: 'flex',
    flexDirection: 'column',
    height: DATE_BUTTON_SIZE,
    width: DATE_BUTTON_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navigationButton: {
    height: DATE_BUTTON_SIZE,
    width: DATE_BUTTON_SIZE,
    minWidth: DATE_BUTTON_SIZE,
  },
  calenderWrapper: {
    marginBottom: '10px',
    overflowY: 'hidden',
    transition: 'all 0.3s',
  },
  row: {
    display: 'flex',
    flexDirection: 'row',
  },
  col: {
    display: 'flex',
    flexDirection: 'column',
    height: DATE_BUTTON_SIZE,
    width: DATE_BUTTON_SIZE,
  },
  dateButton: {
    padding: 0,
    height: DATE_BUTTON_SIZE,
    width: DATE_BUTTON_SIZE,
    minWidth: DATE_BUTTON_SIZE,
    transition: 'background-color 0.3s',
    borderRadius: `50%`,
    boxShadow: `none`,
    color: theme.palette.text.primary,
    [`&:hover`]: {
      boxShadow: `none`,
    },
    [`&.Mui-disabled`]: {
      color: alpha(DISABLED_GREY, 0.3),
      background: 'none',
    },
  },
  rightShapeRadius: {
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
  },
  leftShapeRadius: {
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  },
  greyOut: {
    color: theme.palette.text.disabled,
  },
  today: {
    color: theme.palette.primary.main,
  },
  highlight: {
    backgroundColor: alpha(
      theme.palette.primary.main,
      theme.palette.mode === 'dark' ? 0.3 : 0.1
    ),
    color:
      theme.palette.mode === 'dark'
        ? theme.palette.text.primary
        : theme.palette.primary.main,
    '&:hover': {
      backgroundColor: alpha(
        theme.palette.primary.main,
        theme.palette.mode === 'dark' ? 0.5 : 0.1
      ),
    },
  },
  selected: {
    color: '#ffffff',
    backgroundColor: theme.palette.primary.main,
    '&:hover': {
      backgroundColor: theme.palette.primary.light,
    },
  },
}));

const StaticDatePicker: React.FC<Props> = props => {
  const {
    dates = [],
    highlights = [],
    readonly = false,
    disableBefore = null,
    disableAfter = null,
    onDateClick,
    onPeriodChange,
    defaultPeriod,
    startDayOfWeek = 'sunday',
    disableVariants = [],
  } = props;

  const styles = useStyles();

  const [calendarDate, setCalendarDate] = useState(() => {
    const calendarPeriod =
      defaultPeriod ||
      dayjs(dates && dates[0] ? dates[0] : new Date())
        .startOf('month')
        .toDate();
    return calendarPeriod;
  });

  const handleCalendarChange = useCallback(
    (type: 'year' | 'month') =>
      (event: React.ChangeEvent<HTMLSelectElement>) => {
        const value = parseInt(event.target.value);
        if (type === 'month') {
          setCalendarDate(prev => dayjs(prev).month(value).toDate());
        } else {
          setCalendarDate(prev => dayjs(prev).year(value).toDate());
        }
      },
    []
  );

  const handleDateClick = (date: Date | null) => () => {
    if (readonly) return;
    onDateClick?.(date);
  };

  const handleNextClick = () => {
    const date = dayjs(calendarDate).startOf('month').add(1, 'month').toDate();
    setCalendarDate(date);
  };

  const handlePrevClick = () => {
    const date = dayjs(calendarDate).startOf('month').add(-1, 'month').toDate();
    setCalendarDate(date);
  };

  const defaultPeriodString = defaultPeriod
    ? dayjs(defaultPeriod).format(DATE_FORMAT)
    : '';

  useEffect(() => {
    if (!defaultPeriodString) return;
    setCalendarDate(dayjs(defaultPeriodString).startOf('d').toDate());
  }, [defaultPeriodString]);

  useEffect(() => {
    onPeriodChange?.(calendarDate);
  }, [calendarDate, onPeriodChange]);

  const selectedDates = dates || [];
  const calendarMonth = dayjs(calendarDate).format(MONTH_FORMAT);
  const calendarDates = useMemo(() => {
    const firstDate = dayjs(`${calendarMonth}-01`).toDate();
    return getDatesInArray(firstDate, startDayOfWeek === 'monday' ? 1 : 0);
  }, [calendarMonth]);
  const weekOrderWrappers =
    startDayOfWeek === 'monday'
      ? ['M', 'T', 'W', 'T', 'F', 'S', 'S']
      : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  return (
    <Box sx={styles.root}>
      <Box sx={styles.headerWrapper}>
        <Button sx={styles.navigationButton} onClick={handlePrevClick}>
          <KeyboardArrowLeft />
        </Button>
        <Box>
          <FormControl>
            <NativeSelect
              sx={{ fontWeight: 'bold' }}
              value={dayjs(calendarDate).month()}
              onChange={handleCalendarChange('month')}
              disableUnderline
            >
              {monthList.map(e => (
                <option key={e.value} value={e.value}>
                  {e.label}
                </option>
              ))}
            </NativeSelect>
          </FormControl>
          <FormControl>
            <NativeSelect
              sx={{ fontWeight: 'bold' }}
              value={dayjs(calendarDate).year()}
              onChange={handleCalendarChange('year')}
              disableUnderline
            >
              {yearList
                .filter(
                  year =>
                    (disableBefore
                      ? year.value >= disableBefore?.getFullYear()
                      : true) &&
                    (disableAfter
                      ? year.value <= disableAfter?.getFullYear()
                      : true)
                )
                .map(e => (
                  <option key={e.value} value={e.value}>
                    {e.label}
                  </option>
                ))}
            </NativeSelect>
          </FormControl>
        </Box>
        <Button sx={styles.navigationButton} onClick={handleNextClick}>
          <KeyboardArrowRight />
        </Button>
      </Box>

      <Box sx={styles.weekNameWrapper}>
        {weekOrderWrappers.map((e, i) => (
          <Box key={i} sx={styles.weekName}>
            <Typography variant="caption">{e}</Typography>
          </Box>
        ))}
      </Box>

      <Box>
        {calendarDates.map((row, i) => (
          <Box key={i} display="flex" justifyContent="space-between">
            {row.map(date => {
              const isStart =
                selectedDates.length > 0 &&
                getIsSameDate(selectedDates[0] as Date, date);
              const isEnd =
                selectedDates.length > 0 &&
                getIsSameDate(
                  selectedDates[selectedDates.length - 1] as Date,
                  date
                );
              const isToday = getIsToday(date);
              const isSameMonth = getIsSameMonth(
                date,
                dayjs(`${calendarMonth}-01`).toDate()
              );
              const highlight = getHighlight(date, highlights);
              const isBefore = disableBefore
                ? getIsBefore(disableBefore, date)
                : false;
              const isAfter = disableAfter
                ? getIsAfter(disableAfter, date)
                : false;
              const isBetween =
                selectedDates.length > 0 &&
                getIsBetween(
                  [
                    selectedDates[0] as Date,
                    selectedDates[1] || (selectedDates[0] as Date),
                  ],
                  date
                );
              // Disable if before/after, or if highlight variant is in disableVariants
              const isHighlightDisabled =
                highlight &&
                !getIsDate(highlight) &&
                Array.isArray(disableVariants) &&
                disableVariants.includes((highlight as any).variant);
              const isDisabled = isBefore || isAfter || isHighlightDisabled;

              return (
                <HighlightWrapper
                  key={dayjs(date).format(DATE_FORMAT)}
                  title={
                    !isDisabled &&
                    highlight &&
                    (getIsDate(highlight) ? undefined : highlight?.title)
                  }
                >
                  <Button
                    sx={[
                      styles.dateButton,
                      !isSameMonth && styles.greyOut,
                      isToday && styles.today,
                      Boolean(highlight) && styles.highlight,
                      isBetween && styles.selected,
                      isBetween && !isStart && styles.leftShapeRadius,
                      isBetween && !isEnd && styles.rightShapeRadius,
                    ]}
                    key={dayjs(date).format(DATE_FORMAT)}
                    disabled={isDisabled}
                    onClick={handleDateClick(date)}
                    disableRipple={readonly}
                  >
                    {dayjs(date).format('D')}
                  </Button>
                </HighlightWrapper>
              );
            })}
          </Box>
        ))}
      </Box>
    </Box>
  );
};

const HighlightWrapper: React.FC<{
  title?: string | boolean;
  children: React.ReactNode;
}> = props => {
  return props.title ? (
    <Tooltip title={props.title}>
      {props.children as React.ReactElement<any, any>}
    </Tooltip>
  ) : (
    <>{props.children}</>
  );
};

export default StaticDatePicker;
