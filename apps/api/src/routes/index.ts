import * as express from 'express';
// import requestorRouter from './requestor';
import employeeRouter from './employeeRoutes';

import costCentres from './costCentreRoutes';
// import usersRoutes from './userRoutes';
import userRoutes from './user';
import user from './userRoutes';
import testSessionRoutes from './testSession';
import adminRoutes from './admin';
import fileRoutes from './fileRoutes';
import emailLoggerRoutes from './emailLoggerRoutes';
import masters  from './masterRoutes';
import delegationRoutes from './delegationRoutes';
import companyNameRoutes from './companyName';
import emailRoutes from './emailRoutes';
import loginRoutes from './loginRoutes';

const router = express.Router({ mergeParams: true });

// router.use('/requestor', requestorRouter);

router.use('/employees', employeeRouter);
router.use('/test-session',testSessionRoutes);
router.use('/companynames', companyNameRoutes);
router.use('/cost-centres', costCentres);
router.use('/users', userRoutes);
router.use('/user', user);
router.use('/admin', adminRoutes);
router.use('/file-info', fileRoutes)
router.use('/email-notification', emailLoggerRoutes)
router.use('/masters',masters);
router.use('/delegation',delegationRoutes)
router.use('/test-email',emailRoutes);
router.use('/login', loginRoutes);

export default router;
