import React, { useContext, useState } from 'react';
import {
  Box,
  Typography,
  Dialog,
  DialogContent,
  DialogTitle,
  Button,
  DialogActions,
  Container,
  IconButton,
  SvgIcon,
  Grid,
} from '@mui/material';
import Image from 'next/image';
import TextField from '@mmhe/client/components/TextField';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes } from '@fortawesome/free-solid-svg-icons';
import { updateStatus, TodoList } from '@api/user/todos';
import axios from 'axios';
import UserContext from '@contexts/user/context';

type ApproverItem = TodoList;

type CustomApproveModalProps = {
  open: boolean;
  onClose: () => void;
  item: TodoList | null;
  onApproveSuccess: () => void;
};

import src from '@mmhe/client/assets/images/img_approve.png';
import snackbar from '@modules/snackbar';
import router from 'next/router';

const CustomApproveModal: React.FC<CustomApproveModalProps> = ({
  open,
  onClose,
  item,
  onApproveSuccess,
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
    if (!item) return;

    setIsRequesting(true);
    try {
      const payload = {
        ApprovalStatus: 'Approved',
        ApprovalStatusReason: comment,
      };

      const response = await updateStatus(
        item.todoId.toString(),
        'Approved',
        comment,
        payload
      );

      snackbar.open({ message: 'Approved', variant: 'success' });

      onApproveSuccess();
      handleClose();
    } catch (error) {
      console.error('Approval error:', error);
      let errorMessage = 'Unexpected Error';
      if (axios.isAxiosError(error) && error.response) {
        errorMessage = error.response.data.message || errorMessage;
        snackbar.open({ message: errorMessage, variant: 'error' });
      }
    } finally {
      setIsRequesting(false);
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
        {/* <Typography
            sx={{
              fontSize: `1.125rem`,
              fontWeight: 'bold',
              color: t => t.palette.success.main,
            }}
          >
            {`Approve Request :`}  {item?.referenceNo}
          </Typography> */}
        <Box sx={{ gap: 1, display: 'flex', justifyContent: 'center' }}>
          <Grid
            container
            spacing={2}
            display={'flex'}
            justifyContent={'center'}
          >
            <Grid
              item
              xs={12}
              sm={6}
              display={'flex'}
              justifyContent={'center'}
              flexDirection={{ xs: 'column', sm: 'row' }}
            >
              <Typography
                sx={{
                  fontSize: `1.125rem`,
                  fontWeight: 'bold',
                  color: t => t.palette.success.main,
                }}
              >
                Approve Request
              </Typography>
              <Typography
                sx={{
                  fontSize: `1.125rem`,
                  fontWeight: 'bold',
                  color: t => t.palette.primary.main,
                  ml: 1,
                }}
              >
                {item?.ReferenceNo}
              </Typography>
            </Grid>
          </Grid>
        </Box>
        <Typography
          sx={{
            fontSize: `1.125rem`,
            fontWeight: 400,
            color: t => t.palette.secondary.main,
            mt: 2,
          }}
        >
          Are you sure you want to approve this request from{' '}
          <b>{item?.EmployeeName}</b>
        </Typography>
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
            rows={1}
            fullWidth
            label="Comment"
            value={comment}
            onChange={e => setComment(e.target.value)}
            multiline
          />
        </Container>
      </DialogContent>

      <DialogActions sx={{ px: 4, pb: 5, gap: 4, justifyContent: 'center' }}>
        <Button
          fullWidth
          color="secondary"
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
