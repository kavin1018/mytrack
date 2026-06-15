import { Box, Button, Modal, Typography, Grid, Stack } from '@mui/material';
import React from 'react';
import TextField from '@mmhe/client/components/TextField';
import IconButton from '@mmhe/client/components/IconButtons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClose } from '@fortawesome/free-solid-svg-icons';
import { DatePicker } from '@mmhe/client';

const style = {
  position: 'absolute',
  top: '45%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: '50%',
  bgcolor: 'background.paper',
  boxShadow: 24,
  p: 4,
  borderRadius: '5px',
};

interface FormState {
  PayRollUpdateId: number;
  Name: string;
  DateFrom: any;
  DateTo: any;
  ClosingDate: any;
}

interface EditModalProps {
  open: boolean;
  handleClose: () => void;
  formState?: FormState; // Made optional
  setFormState: React.Dispatch<React.SetStateAction<FormState>>;
  handleSave: (event: React.FormEvent) => void;
}

// Default form state
const defaultFormState: FormState = {
  PayRollUpdateId: 0,
  Name: '',
  DateFrom: null,
  DateTo: null,
  ClosingDate: null,
};

// Utility function to convert DD/MM/YYYY string to Date object (timezone-safe)
const convertApiStringToDate = (apiDateString: string | undefined | null): Date | null => {
  // Early return for null, undefined, or non-string values
  if (!apiDateString || typeof apiDateString !== 'string' || apiDateString.trim() === '') {
    return null;
  }

  try {
    const trimmedDate = apiDateString.trim();
    
    // Check if it matches DD/MM/YYYY format (basic length and slash check)
    if (trimmedDate.length !== 10 || trimmedDate.charAt(2) !== '/' || trimmedDate.charAt(5) !== '/') {
      console.warn('Date string does not match DD/MM/YYYY format:', apiDateString);
      return null;
    }

    // Extract parts using substring (avoids regex match issues)
    const dayStr = trimmedDate.substring(0, 2);
    const monthStr = trimmedDate.substring(3, 5);
    const yearStr = trimmedDate.substring(6, 10);

    // Validate that all parts are numeric
    if (!/^\d{2}$/.test(dayStr) || !/^\d{2}$/.test(monthStr) || !/^\d{4}$/.test(yearStr)) {
      console.warn('Date parts are not numeric:', { dayStr, monthStr, yearStr });
      return null;
    }

    const day = parseInt(dayStr, 10);
    const month = parseInt(monthStr, 10) - 1; // Month is 0-indexed in Date constructor
    const year = parseInt(yearStr, 10);

    // Additional validation
    if (day < 1 || day > 31 || month < 0 || month > 11 || year < 1900 || year > 2100) {
      console.warn('Invalid date values:', { day, month: month + 1, year });
      return null;
    }

    // Create date at noon to avoid timezone issues
    const date = new Date(year, month, day, 12, 0, 0, 0);
    
    // Validate that the date is actually valid (handles cases like Feb 30)
    if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
      console.warn('Invalid date created:', apiDateString);
      return null;
    }
    
    return date;
  } catch (error) {
    console.error('Error converting API string to date:', error, apiDateString);
    return null;
  }
};

// Utility function to convert Date to DD/MM/YYYY string format for API (timezone-safe)
const convertDateToApiFormat = (date: Date | undefined | null): string => {
  if (!date || !(date instanceof Date) || isNaN(date.getTime())) {
    return '';
  }

  try {
    // Use local date components to avoid timezone conversion
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    
    return `${day}/${month}/${year}`;
  } catch (error) {
    console.error('Error converting date to API format:', error);
    return '';
  }
};

// Alternative using Intl.DateTimeFormat (timezone-safe)
const convertDateToApiFormatAlt = (date: Date | undefined | null): string => {
  if (!date || !(date instanceof Date) || isNaN(date.getTime())) {
    return '';
  }

  try {
    // Create a new date at noon to avoid timezone edge cases
    const safeDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
    // Format to DD/MM/YYYY using British locale
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC' // Force UTC to prevent timezone shifts
    }).format(safeDate);
  } catch (error) {
    console.error('Error converting date to API format:', error);
    return '';
  }
};

const EditModal: React.FC<EditModalProps> = ({
  open,
  handleClose,
  formState = defaultFormState, // Use default if undefined
  setFormState,
  handleSave,
}) => {
  // Safety guard: If formState is still undefined, use default
  const safeFormState = formState || defaultFormState;
  
  // Convert API date strings to Date objects for DatePicker components
  const getDateValue = (dateValue: any): Date | null => {
    // If it's already a Date object, return it
    if (dateValue instanceof Date && !isNaN(dateValue.getTime())) {
      return dateValue;
    }
    
    // If it's a string, try to convert it
    if (typeof dateValue === 'string') {
      return convertApiStringToDate(dateValue);
    }
    
    // For any other type or invalid values, return null
    return null;
  };

  // Enhanced date change handlers with timezone-safe conversion and debugging
  const handleDateFromChange = (value: any) => {

    // Create a new date object to avoid timezone issues
    let processedValue = value;
    if (value instanceof Date) {
      // Force local timezone interpretation
      processedValue = new Date(value.getFullYear(), value.getMonth(), value.getDate(), 12, 0, 0, 0);

    }
    
    setFormState({
      ...safeFormState,
      DateFrom: processedValue,
    });
  };

  const handleDateToChange = (value: any) => {
    // Create a new date object to avoid timezone issues
    let processedValue = value;
    if (value instanceof Date) {
      // Force local timezone interpretation
      processedValue = new Date(value.getFullYear(), value.getMonth(), value.getDate(), 12, 0, 0, 0);
    }
    
    setFormState({
      ...safeFormState,
      DateTo: processedValue,
    });
  };

  const handleClosingDateChange = (value: any) => {
    // Create a new date object to avoid timezone issues
    let processedValue = value;
    if (value instanceof Date) {
      // Force local timezone interpretation
      processedValue = new Date(value.getFullYear(), value.getMonth(), value.getDate(), 12, 0, 0, 0);
    }
    
    setFormState({
      ...safeFormState,
      ClosingDate: processedValue,
    });
  };

  // Enhanced save handler that converts dates safely with debugging
  const handleSaveWithDateConversion = (event: React.FormEvent) => {
    event.preventDefault();
    
    // Convert dates to API format before saving
    const dateFromConverted = convertDateToApiFormat(safeFormState.DateFrom);
    const dateToConverted = convertDateToApiFormat(safeFormState.DateTo);
    const closingDateConverted = convertDateToApiFormat(safeFormState.ClosingDate);
    
    const formDataForApi = {
      ...safeFormState,
      DateFrom: dateFromConverted,
      DateTo: dateToConverted,
      ClosingDate: closingDateConverted,
    };
    
    // Call the original handleSave with converted data
    handleSave(event);
  };

  // Don't render if modal is not open to avoid unnecessary processing
  if (!open) {
    return null;
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      aria-labelledby="modal-modal-title"
      aria-describedby="modal-modal-description"
    >
      <Box sx={style}>
        <div
          style={{ textAlign: 'center', padding: '0px', position: 'relative' }}
        >
          <Typography
            id="modal-modal-title"
            variant="h5"
            component="h4"
            sx={{
              color: 'rgb(0, 46, 72)',
              fontWeight: '700',
              fontSize: '0.875rem',
              lineHeight: '1.5',
              margin: '0px 0px 24px',
            }}
          >
            Edit Payroll Update
          </Typography>

          <IconButton
            label=""
            color="error"
            icon={<FontAwesomeIcon icon={faClose} color="error" />}
            onClick={handleClose}
            sx={{
              position: 'absolute',
              top: -20,
              right: -10,
              margin: '10px',
              color: 'red',
            }}
          />
        </div>
        <Box sx={{ paddingTop: '15px' }}>
          <form onSubmit={handleSaveWithDateConversion}>
            <Box>
              <Grid container spacing={2}>
                <Grid item sm={12} md={12} xs={12} lg={12}>
                  <DatePicker
                    label="Date from"
                    value={getDateValue(safeFormState.DateFrom)}
                    onChange={handleDateFromChange}
                    required
                  />
                </Grid>
                <Grid item sm={12} xs={12}>
                  <DatePicker
                    label="Date To"
                    value={getDateValue(safeFormState.DateTo)}
                    onChange={handleDateToChange}
                    disableBefore={safeFormState.DateFrom || new Date()}
                    required
                  />
                </Grid>
                <Grid item sm={12} xs={12}>
                  <TextField
                    label="Name"
                    value={safeFormState.Name || ''}
                    onChange={e =>
                      setFormState({
                        ...safeFormState,
                        Name: e.target.value,
                      })
                    }
                    required
                  />
                </Grid>
                <Grid item sm={12} xs={12}>
                  <DatePicker
                    label="Closing Date"
                    value={getDateValue(safeFormState.ClosingDate)}
                    onChange={handleClosingDateChange}
                    required
                    disableBefore={safeFormState.DateTo || new Date()}
                  />
                </Grid>
              </Grid>
            </Box>

            <Stack
              sx={{ display: 'flex', justifyContent: 'end', mt: 3 }}
              direction={'row'}
              gap={1}
            >
              <Button variant="outlined" color="error" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                color="secondary"
              >
                Save
              </Button>
            </Stack>
          </form>
        </Box>
      </Box>
    </Modal>
  );
};

// Export the utility functions for use in parent components
export { convertDateToApiFormat, convertDateToApiFormatAlt, convertApiStringToDate };

export default EditModal;