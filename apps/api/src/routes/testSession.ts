import * as express from 'express';
import sessionModule from '@modules/session';
import * as controller from '@root/controllers/testController';

const router = express.Router({ mergeParams: true });

router.get(
  '/',
  sessionModule.middleware.authenticate(),
  controller.getUsers
);

export default router;