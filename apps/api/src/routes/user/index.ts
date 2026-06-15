import * as express from 'express';
import toDoRoutes from './todoRoutes';
import submissionRoutes from './submissionRoutes';
import daily from './daily';
import dashboard from './dashboard';
import approver from './approverRoutes';
import changeApproverRequest from './changeApproverRequestRoutes';
import report from './report';
import mytimesheet from './mytimesheetRoutes';


const router = express.Router({ mergeParams: true });

router.use('/todos', toDoRoutes)
router.use('/submissions', submissionRoutes)
router.use('/daily', daily);
router.use('/dashboard', dashboard);
router.use('/approver',approver);
router.use('/change-approver-request', changeApproverRequest);
router.use('/report', report);
router.use('/mytimesheet', mytimesheet);

export default router;