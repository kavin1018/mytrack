import React, { useContext, useState } from 'react';
import {
  Box,
  Typography,
  Dialog,
  DialogContent,
  DialogTitle,
  TextField,
  Button,
  DialogActions,
  Container,
  IconButton,
  SvgIcon,
} from '@mui/material';
import Image from 'next/image';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes } from '@fortawesome/free-solid-svg-icons';
import { updateItem, ApproverInfo } from '@api/admin/change-approver-admin';
import UserContext from '@contexts/user/context';
import axios from 'axios';

type ApproverItem = ApproverInfo;

type CustomApproveModalProps = {
  open: boolean;
  onClose: () => void;
  employeeId: number | null;
  item: ApproverItem | null;
  onApproveSuccess: () => void;
  requestId?: string | any;
};

import src from '@mmhe/client/assets/images/img_approve.png';
import snackbar from '@modules/snackbar';
import router from 'next/router';

const CustomApproveModal: React.FC<CustomApproveModalProps> = ({
  open,
  onClose,
  item,
  onApproveSuccess,
  requestId,
}) => {
  const [comment, setComment] = useState('');
  const [isRequesting, setIsRequesting] = useState(false);
  const [loading, setLoading] = useState(true);
  const { user } = useContext(UserContext);

  const handleClose = () => {
    onClose();
    setComment('');
  };

  const handleApprove = async () => {
    if (!item) {
      console.warn('No item selected.');
      return;
    }

    setIsRequesting(true);
    setLoading(true);
    // const approverEmployeeId = user?.employee.employeeId;
    const ChangeApproverRequestId = requestId;
   

    try {
      const response = await updateItem(
        item.ChangeApproverRequestId.toString() || ChangeApproverRequestId,
        {
          ReferenceNo: item.referenceNo ?? item.ReferenceNo,
          EmployeeId: item.EmployeeId,
          ApprovalStatus: 'Approved',
          Comment: comment,
          ApproverEmployeeIds: item.ApproverEmployeeIds,
          // ApproverEmployeeId: Number(approverEmployeeId)
        }
      );
  
      snackbar.open({ message: 'Approved', variant: 'success' });
      setLoading(true);
      handleClose();
      router.push('/admin/change-approver');
    } catch (error) {
      console.error('Approval error:', error);
      let errorMessage = 'Unexcpected Error.';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = `(Status Code : ${error.response.data.statusCode}) => ${
          error.response.data.message || errorMessage
        }`;
      }
      snackbar.open({ message: errorMessage, variant: 'error' });
    } finally {
      setIsRequesting(false);
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={!isRequesting ? handleClose : undefined}
      fullWidth
      maxWidth="md"
      PaperProps={{ sx: { overflow: 'visible' } }}
    >
      <Box>
        <IconButton
          color="error"
          sx={{ position: 'absolute', top: 15, right: 17 }}
          onClick={!isRequesting ? handleClose : undefined}
        >
          <SvgIcon>
            <FontAwesomeIcon icon={faTimes} />
          </SvgIcon>
        </IconButton>
      </Box>

      <Image
        src={src}
        alt="Approve request illustration image"
        style={{
          width: 130,
          height: 130,
          left: '50%',
          position: 'absolute',
          transform: 'translate(-50%, -50%)',
        }}
      />

      <DialogTitle sx={{ mt: 8 }}>
        <Box
          sx={{
            gap: 1,
            display: 'flex',
            justifyContent: 'center',
            flexDirection: 'column',
          }}
        >
          <Typography
            sx={{
              fontSize: `1.125rem`,
              fontWeight: 'bold',
              color: t => t.palette.secondary.main,
            }}
          >
            {`Are you sure you want to approve this request from: `}
          </Typography>
          <Typography
            sx={{
              fontSize: `1.125rem`,
              fontWeight: 'bold',
              color: t => t.palette.primary.main,
            }}
          >
            {item?.referenceNo ?? item?.ReferenceNo} -{' '}
            {item?.EmployeeName ?? item?.Requestor}
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ paddingTop: `5px !important` }}>
        <Container
          sx={{
            gap: 2,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <TextField
            fullWidth
            label="Comment"
            multiline
            rows={5}
            value={comment}
            onChange={e => setComment(e.target.value)}
          />
        </Container>
      </DialogContent>

      <DialogActions sx={{ px: 4, pb: 5, gap: 4, justifyContent: 'center' }}>
        <Button
          fullWidth
          color="error"
          variant="outlined"
          sx={{ maxWidth: 95 }}
          disabled={isRequesting}
          onClick={handleClose}
        >
          No
        </Button>

        <Button
          fullWidth
          color="success"
          variant="contained"
          sx={{ maxWidth: 95, color: '#FFFFFF' }}
          disabled={isRequesting}
          onClick={handleApprove}
        >
          Yes
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CustomApproveModal;
