import { ConfirmDialogModule } from '@mmhe/client';

const confirmDialog = ConfirmDialogModule.create({
  defaultProps: {
    TitleProps: { variant: 'h5', textAlign: 'center' },
    DialogProps: {
      fullWidth: true,
      maxWidth: 'sm',
      PaperProps: {
        sx: {
          py: `30px`,
          px: { xs: `10px`, md: `30px` },
          borderRadius: `20px`,
          backgroundColor: t => t.palette.background.default,
        },
      },
    },
    DialogActionsProps: {
      sx: { justifyContent: 'space-around' },
    },
    ActionButtonProps: {
      sx: { width: '100%', maxWidth: 134 },
    },
    CloseButtonProps: {
      sx: {
        position: 'absolute',
        right: t => t.spacing(1),
        top: t => t.spacing(1),
        color: t => t.palette.text.primary,
      },
    },
    DialogContentProps: {
      sx: {
        py: `30px`,
        px: { xs: `10px`, md: `50px` },
      },
    },
  },
});

export default confirmDialog;
