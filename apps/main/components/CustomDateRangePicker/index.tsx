import dayjs from 'dayjs';
import { useState, useCallback, ReactNode } from 'react';
import {
  Popover,
  FormControl,
  FormHelperText,
  SvgIcon,
  TextFieldProps,
  TextField as MUITextField,
  styled,
  InputAdornment,
} from '@mui/material';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import { constants as CoreConstants } from '@mmhe/core';
import { HighlightDate } from '@mmhe/client/components/StaticDatePicker/types';
import PopoverContent from './PopoverContent';
import { DateRange } from '@mmhe/client/components/DateRangePicker/types';
import { COLOR } from '@mmhe/client/constants/theme';

export type Props = {
  label?: string;
  value?: DateRange;
  onChange?: (d: DateRange) => any;
  separator?: string;
  dateDisplayFormat?: string;
  highlights?: HighlightDate[];
  /**
   * Time of the selected date.
   * `start` means the time is set to `00:00:00`.
   * `end` means the time is set to `23:59:59`.
   * Default value is set to `start`.
   */
  helperText?: string;
  error?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  disableConfirm?: boolean;
  disableBefore?: Date | null;
  disableAfter?: Date | null;
  endIcon?: ReactNode | null;
  renderComponent?: ({
    dateRange,
    onClick,
    isOpen,
  }: {
    dateRange: DateRange;
    onClick: (event: any) => any;
    isOpen: boolean;
  }) => React.ReactNode;
  disableVariants?: string[];
};

export type { DateRange };

const DEFAULT_SEPARATOR = ` - `;
const DEFAULT_LABEL = `Please date range`;
const DEFAULT_DATE_DISPLAY_FORMAT = CoreConstants.DATE_DISPLAY_FORMAT;
const borderColor = '#DDD !important';
const errorColor = '#D60000';
const inputStyle = (props: TextFieldProps) => {
  const newBorderColor = props.error ? errorColor : borderColor;
  return {
    borderRadius: 50,
    backgroundColor: 'white',
    marginBottom: 0,
    '& fieldset': {
      borderColor: `${newBorderColor} !important`,
      borderWidth: 1,
    },
    '&:hover': {
      '& fieldset': {
        borderColor: `${newBorderColor} !important`,
      },
    },
    '& .MuiSvgIcon-root': {
      color: COLOR.PRIMARY,
      fontSize: '1.3em',
    },
    '&.MuiOutlinedInput-root.Mui-disabled': {
      borderColor: `${newBorderColor} !important`,
      backgroundColor: borderColor,
    },
    '&.MuiInputBase-multiline': {
      borderRadius: 20,
    },
  };
};
const StyledInput = styled(MUITextField)(inputStyle);

export function DateRangePicker(props: Props) {
  const {
    label = DEFAULT_LABEL,
    value = null,
    onChange = () => {},
    separator = DEFAULT_SEPARATOR,
    dateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
    highlights = [],
    error = false,
    disabled = false,
    readonly = false,
    disableConfirm = false,
    disableBefore = null,
    disableAfter = null,
    helperText,
    endIcon = <CalendarMonthOutlinedIcon />,
    renderComponent,
    disableVariants = [],
  } = props;

  const [anchorEl, setAnchorEl] = useState<Element | null>(null);

  const handleOpenModal = useCallback(
    (event: React.MouseEvent<HTMLInputElement>) => {
      setAnchorEl(event.currentTarget);
    },
    []
  );

  const handleCloseModal = useCallback(() => {
    setAnchorEl(null);
  }, []);

  const handleDateChange = (date: DateRange) => {
    onChange(date);
  };

  return (
    <FormControl fullWidth>
      {renderComponent?.({
        dateRange: value,
        onClick: handleOpenModal,
        isOpen: anchorEl ? true : false,
      }) || (
        <>
          <StyledInput
            error={error}
            disabled={disabled}
            label={label}
            value={
              value
                ? !value[1]
                  ? `${dayjs(value[0]).format(dateDisplayFormat)}`
                  : `${dayjs(value[0]).format(
                      dateDisplayFormat
                    )}${separator}${dayjs(value[1]).format(dateDisplayFormat)}`
                : `-`
            }
            onClick={handleOpenModal}
            InputProps={{
              readOnly: true,
              endAdornment: (
                <InputAdornment position="end">
                  {endIcon === null ? undefined : (
                    <SvgIcon
                      sx={{
                        position: 'absolute',
                        right: 10,
                      }}
                    >
                      {endIcon}
                    </SvgIcon>
                  )}
                </InputAdornment>
              ),
            }}
          />
        </>
      )}

      {Boolean(helperText) && (
        <FormHelperText error={error}>{helperText}</FormHelperText>
      )}

      <Popover
        open={Boolean(anchorEl)}
        onClose={handleCloseModal}
        anchorEl={anchorEl}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
      >
        <PopoverContent
          value={value}
          highlights={highlights}
          readonly={readonly}
          disableBefore={disableBefore}
          disableAfter={disableAfter}
          disableConfirm={disableConfirm}
          onCloseModal={handleCloseModal}
          onChange={handleDateChange}
          disableVariants={disableVariants}
        />
      </Popover>
    </FormControl>
  );
}

export default DateRangePicker;
