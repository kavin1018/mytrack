import {
  Box,
  Button,
  Modal,
  Typography,
  Grid,
  Stack,
  FormControlLabel,
  Checkbox,
  TextField as MUITextField
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import TextField from '@mmhe/client/components/TextField';
import IconButton from '@mmhe/client/components/IconButtons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClose } from '@fortawesome/free-solid-svg-icons';
import Autocomplete from '@mui/material/Autocomplete';
import { getGrade } from '@api/admin/excludeGroup';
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
    ExcludeGroupId: number;
    Type: string | string[];
   
  };
  setFormState: React.Dispatch<
    React.SetStateAction<{
      ExcludeGroupId: number;
      Type: string | string[];
    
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
    ExcludeGroupId: 0,
    Type: '',
    
  };

  // Use formState if provided, otherwise use default values
  const currentFormState = formState || defaultFormState;

  const [GradeTypeoptions, setGradeoptions] =
    useState<TypeOption[]>([]);

  // Fetch Incomplete Attendance Type options
 useEffect(() => {
  const fetchAttendanceType = async () => {
    try {
      const gradeData = await getGrade();
      const formattedOptions = gradeData.map((item, index) => ({
        id: index,
        value: item.eGroup,
        label: item.eGroup,
      }));
      setGradeoptions(formattedOptions);

    } catch (error) {
      console.error('Error fetching Group Type:', error);
      snackbar.open('Failed to fetch Group Type', {
        variant: 'error',
      });
    }
  };
  fetchAttendanceType();
}, []);

  // Handle dropdown change for Day Status
  const handleGradeChange = (value: unknown) => {
    if (setFormState) {
      setFormState({
        ...currentFormState,
        Type: value as string,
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
            Edit Exclude Group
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
                  <Autocomplete
                    multiple
                    options={GradeTypeoptions}
                    getOptionLabel={option => option.label}
                    value={GradeTypeoptions.filter(opt => Array.isArray(currentFormState.Type) ? currentFormState.Type.includes(opt.value) : false)}
                    onChange={(event, newValue) => {
                      setFormState({
                        ...currentFormState,
                        Type: newValue.map(opt => opt.value),
                      });
                    }}
                    renderInput={params => (
                      <MUITextField {...params} label="Select Group(s)" required />
                    )}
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