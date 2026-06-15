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
import React from 'react';
import TextField from '@mmhe/client/components/TextField';
import IconButton from '@mmhe/client/components/IconButtons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClose } from '@fortawesome/free-solid-svg-icons';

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
    DayStatusId: number;
    DayStatusType: string;
    IsSalaryDeduction: number;
  };
  setFormState: React.Dispatch<
    React.SetStateAction<{
      DayStatusId: number;
      DayStatusType: string;
      IsSalaryDeduction: number;
    }>
  >;
  handleSave: (event: React.FormEvent) => void;
}

const EditModal: React.FC<EditModalProps> = ({
  open,
  handleClose,
  formState,
  setFormState,
  handleSave,
}) => {
  // Ensure formState is defined before accessing its properties
  const educationLevel = formState?.DayStatusType || '';
  const IsSalaryDeduct = formState?.IsSalaryDeduction || 0;

  const handleSalaryDeductionChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (setFormState) {
      setFormState({
        ...formState,
        IsSalaryDeduction: event.target.checked ? 1 : 0,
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
              fontSize: {xs:'0.75rem', sm:'0.875rem',md:'1rem'},
              lineHeight: '1.5',
              margin: '0px 0px 24px',
            }}
          >
            Edit Day Status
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
                <Grid item sm={12} md={12} xs={12} lg={12}>
                  <TextField
                    label="Enter Day Status*"
                    value={educationLevel}
                    onChange={e =>
                      setFormState({
                        ...formState,
                        DayStatusType: e.target.value,
                      })
                    }
                  />
                </Grid>
                <Grid item sm={12} xs={12}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={IsSalaryDeduct === 1}
                        onChange={handleSalaryDeductionChange}
                      />
                    }
                    label="Salary Deduction"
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
