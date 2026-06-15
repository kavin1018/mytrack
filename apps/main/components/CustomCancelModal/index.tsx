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
  Grid,
} from '@mui/material';
import Image from 'next/image';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes } from '@fortawesome/free-solid-svg-icons';
import { updateItem, UserInfo } from '@api/user/submissionList'; // You'll need to create this function
import UserContext from '@contexts/user/context';
import snackbar from '@modules/snackbar';
import src from '@mmhe/client/assets/images/img_reject.png';
import { useRouter } from 'next/router';

type CustomApproveModalProps = {
  open: boolean;
  onClose: () => void;
  item: UserInfo | null;
  onApproveSuccess: () => void;
};

const CustomApproveModal: React.FC<CustomApproveModalProps> = ({ open, onClose, item, onApproveSuccess }) => {
  const [comment, setComment] = useState('');
  const [isRequesting, setIsRequesting] = useState(false);
  const { user } = useContext(UserContext);
  const router = useRouter();

  const handleClose = () => {
    onClose();
    setComment('');
  };

const handleApprove = async () => {
  if (!item || !user) return;

  setIsRequesting(true);
  try {
    const response = await updateItem(item.SubmissionId, 'Cancelled', comment);

    snackbar.open({message:'Cancelled', variant:'error'});
    setTimeout(() => {
      router.push({
        pathname: '/user/submissions',
        query: { tab: 'Cancelled' }
      });
    }, 1500);
    handleClose();
  } catch (error) {
    console.error('Approval error:', error);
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
        alt="Cancel request illustration image"
        style={{
          width: 130,
          height: 130,
          left: '50%',
          position: 'absolute',
          transform: 'translate(-50%, -50%)',
        }}
      />

      <DialogTitle sx={{ mt: 8 }}>
        <Box sx={{ gap: 1, display: 'flex', justifyContent: 'center' }}>
          <Grid container spacing={2} display={'flex'} justifyContent={'center'}>
            <Grid item xs={12} sm={6} display={'flex'} justifyContent={'center'} flexDirection={{ xs: 'column', sm: 'row' }}>
              <Typography
                sx={{
                  fontSize: `1.125rem`,
                  fontWeight: 'bold',
                  color: t => t.palette.error.main,
                }}
              >
                {`Cancel Request :`}
              </Typography>
              <Typography
                sx={{
                  fontSize: `1.125rem`,
                  fontWeight: 'bold',
                  color: t => t.palette.primary.main,
                  ml: 1,
                }}
              >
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
          Are you sure you want to cancel this request from?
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
            fullWidth
            label="Cancel Reason"
            value={comment}
            onChange={e => setComment(e.target.value)}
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
          color="error"
          variant="contained"
          sx={{ maxWidth: 95, color: '#FFFFFF' }}
          disabled={isRequesting}
          onClick={handleApprove} // Call the cancel function
        >
          Yes
        </Button>
      </DialogActions>
    </Dialog>
  );

};

export default CustomApproveModal;