import { SnackbarModule } from '@mmhe/client';

const snackbar = SnackbarModule.create({
  defaultProps: {
    vertical: 'top',
    horizontal: 'center',
    variant: 'success',
    ContentProps: {},
  },
});

export default snackbar;
