import * as express from 'express';
import emailTemplates from './emailTemplateRoutes';
import daystatus from './daystatus';
import updatededuction from './updatededuction';
import updatepayback from './updatepayback';
import payroll from './payroll';
import report from './report';
import excludestaff from './excludestaff';
import excludegroup from './excludegroup';
import excludegrade from './excludegrade';
import approvers from './approverRoutes';
import changeApproverRequests from './changeApproverRequestRoutes';
import roleRoutes from './roleRoutes';
import permissionRoutes from './permissionRoutes';
import employeeRoleRoutes from './employeeRoleRoutes';
import incompleteStatusRoutes from './incompleteStatusRoute';
import syncDailyData from './syncDailyDataRoutes';
import migrationRoutes from './migrationRoutes';
import sapTemplate from './sapTemplate';

const router = express.Router({ mergeParams: true });

router.use('/email-template', emailTemplates);
router.use('/daystatus', daystatus);
router.use('/payroll', payroll);

router.use('/approver', approvers);

router.use('/change-approver-request', changeApproverRequests);

router.use('/role', roleRoutes);
router.use('/updatededuction', updatededuction);
router.use('/updatepayback', updatepayback);
router.use('/excludestaff', excludestaff);
router.use('/excludegroup', excludegroup);
router.use('/excludegrade', excludegrade);
router.use('/permission', permissionRoutes);
router.use('/employee-role',employeeRoleRoutes);
router.use('/report', report);
router.use('/incomplete-status', incompleteStatusRoutes);
router.use('/sync-daily-data',syncDailyData);
router.use('/migration',migrationRoutes);
router.use('/', sapTemplate);

export default router;