import * as express from 'express';
import sessionModule from '@modules/session';
import DashboardController from '@root/controllers/user/dashboard';

const router = express.Router({ mergeParams: true });


/**
 * @swagger
 * tags:
 *   name: Approver
 *   description: Approver management API
 */

/**
 * @swagger
 * /api/users/daily:
 *   get:
 *     summary: Get Change Approver Current Data
 *     tags: [Approver]
 *     parameters:
 *       - in: query
 *         name: employeeId
 *         type: integer
 *         description: EmployeeId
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
    DashboardController.getDashboard
);

export default router;