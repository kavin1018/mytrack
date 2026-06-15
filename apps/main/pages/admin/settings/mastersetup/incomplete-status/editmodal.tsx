import {
  Box,
  Button,
  Modal,
  Typography,
  Grid,
  Stack,
  FormControlLabel,
  Checkbox,
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import TextField from '@mmhe/client/components/TextField';
import IconButton from '@mmhe/client/components/IconButtons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClose } from '@fortawesome/free-solid-svg-icons';
import { Select } from '@mmhe/client/components';
import { getDayStatusTypes } from '@api/admin/incompleteStatus';
import snackbar from '@modules/snackbar';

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

interface EditModalProps {
  open: boolean;
  handleClose: () => void;
  formState: {
    IncompleteStatusId: number;
    IncompleteStatus: string;
    Reason: string;
    Justification: string;
    IsAttachment: number;

  };
  setFormState: React.Dispatch<
    React.SetStateAction<{
      IncompleteStatusId: number;
      IncompleteStatus: string;
      Reason: string;
      Justification: string;
      IsAttachment: number;
    }>
  >;
  handleSave: (event: React.FormEvent) => void;
}

interface TypeOption {
  id: number;
  value: string;
  label: string;
}

const EditModal: React.FC<EditModalProps> = ({
  open,
  handleClose,
  formState,
  setFormState,
  handleSave,
}) => {
  // Default values to prevent undefined errors
  const defaultFormState = {
    IncompleteStatusId: 0,
    IncompleteStatus: '',
    Reason: '',
    Justification: '',
    IsAttachment: 0,
  };

  // Use formState if provided, otherwise use default values
  const currentFormState = formState || defaultFormState;

  const [dayTypeOptions, setDayTypeOptions] =
    useState<TypeOption[]>([]);

  // Fetch Incomplete Attendance Type options
  useEffect(() => {
    const fetchAttendanceType = async () => {
      try {
        const dayStatusTypes = await getDayStatusTypes();
        const formattedOptions = dayStatusTypes.map((item:any) => ({
          id: Number(item.DayStatusId),
          value: item.DayStatusType,
          label: item.DayStatusType,
        }));
        setDayTypeOptions(formattedOptions);
      } catch (error) {
        console.error('Error fetching Attendance Type:', error);
        snackbar.open('Failed to fetch IncompleteAttendance Type', {
          variant: 'error',
        });
      }
    };
    fetchAttendanceType();
  }, []);

  // Handle dropdown change for Day Status
  const handleDayStatusChange = (value: unknown) => {
    if (setFormState) {
      setFormState({
        ...currentFormState,
        IncompleteStatus: value as string,
      });
    }
  };



  const handleAttachmentChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (setFormState) {
      setFormState({
        ...currentFormState,
        IsAttachment: event.target.checked ? 1 : 0,
      });
    }
  };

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
            Edit Incomplete Status Type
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
          <form onSubmit={handleSave}>
            <Box>
              <Grid container spacing={2}>
                <Grid item sm={12} xs={12}>
                  <Select
                    label="Select Day Status"
                    value={currentFormState.IncompleteStatus}
                    required
                    options={dayTypeOptions}
                    onChange={handleDayStatusChange}
                  />
                </Grid>
                <Grid item sm={12} xs={12}>
                  <TextField
                    label="Reason"
                    value={currentFormState.Reason}
                    onChange={e =>
                      setFormState &&
                      setFormState({
                        ...currentFormState,
                        Reason: e.target.value,
                      })
                    }
                    required
                  />
                </Grid>
                <Grid item sm={12} xs={12}>
                  <TextField
                    label="Justification"
                    value={currentFormState.Justification}
                    onChange={e =>
                      setFormState &&
                      setFormState({
                        ...currentFormState,
                        Justification: e.target.value,
                      })
                    }
                  />
                </Grid>
                {/* <Grid item sm={6} xs={12} mt={'0.5rem'}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={currentFormState.IsSalaryDeduction === 1}
                        onChange={handleSalaryDeductionChange}
                      />
                    }
                    label="Salary Deduction"
                  />
                </Grid> */}
                <Grid item sm={6} xs={12} mt={'0.5rem'}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={currentFormState.IsAttachment === 1}
                        onChange={handleAttachmentChange}
                      />
                    }
                    label="Attachment"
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
                variant="contained"
                color="secondary"
                onClick={handleSave}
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

export default EditModal;
