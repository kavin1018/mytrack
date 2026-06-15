import React from 'react';
import { NProgressModule } from '@mmhe/client';

const NProgressComponent = NProgressModule.create({
  showSpinner: false,
});

export default React.memo(NProgressComponent);
