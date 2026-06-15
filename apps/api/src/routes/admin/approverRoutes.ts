import * as express from 'express';
import sessionModule from '@modules/session';
import ApproverController from '@root/controllers/admin/approver';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * tags:
 *   name: Approver
 *   description: Approver management API
 */

/**
 * @swagger
 * /api/admin/approver:
 *   get:
 *     summary: Get Change Approver Current Data
 *     tags: [Approver]
 *     responses:
 *       200:
 *         description: Approver Current data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 message:
 *                   type: string
 *                   example: "Change Approver Current data retrieved successfully"
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     ApproverEmployeeId:
 *                       type: integer
 *                       example: 854745
 *       404:
 *         description: No Change Approver data found
 *       500:
 *         description: Internal server error
 */

router.get('/', 
    sessionModule.middleware.authenticate(),
    ApproverController.getAllApprover
);


/**
 * @swagger
 * /api/admin/approver/empty:
 *   get:
 *     summary: Get Empty Approver List Data
 *     tags: [Approver]
 *     parameters:
 *       - in: query
 *         name: employeeId
 *         type: integer
 *         description: EmployeeId
 *     responses:
 *       200:
 *         description: Empty Approver list data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 message:
 *                   type: string
 *                   example: "Empty Approvers list data retrieved successfully"
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     ApproverEmployeeId:
 *                       type: integer
 *                       example: 854745
 *       404:
 *         description: No Change Approver data found
 *       500:
 *         description: Internal server error
 */

router.get('/empty', 
    sessionModule.middleware.authenticate(),
    ApproverController.getEmployeesHavingNoApprover
);


export default router;