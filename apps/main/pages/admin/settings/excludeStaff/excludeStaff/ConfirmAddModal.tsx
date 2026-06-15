import React from 'react';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Button from '@mui/material/Button';

interface ConfirmAddModalProps {
  open: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

const ConfirmAddModal: React.FC<ConfirmAddModalProps> = ({ open, onConfirm, onClose }) => {
  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Confirmation</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Are you sure you want to add the selected employees to the Exclude Staff list?
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center' }}> 
        <Button onClick={onConfirm} color="success" variant="contained">
          Yes
        </Button>
        <Button onClick={onClose} color="error" variant="outlined">
          No
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmAddModal;
