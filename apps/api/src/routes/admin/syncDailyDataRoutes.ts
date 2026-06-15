import * as express from 'express';
import sessionModule from '@modules/session';
import SyncDailyDataController from '@root/controllers/admin/syncDailyDataController';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * tags:
 *   name: SyncDailyData
 *   description: SyncDailyData management API
 */

/**
 * @swagger
 * /api/admin/sync-daily-data:
 *   post:
 *     summary: Create a new Change Approver Request
 *     tags: [SyncDailyData]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             properties:
 *               ApproverEmployeeIds:
 *                 type: string
 *                 example: 25477,254744
 *               ApproverEmployeeId:
 *                 type: integer
 *                 example: 25477
 *               Verifier1EmployeeId:
 *                 type: integer
 *                 example: 25477
 *               Verifier2EmployeeId:
 *                 type: integer
 *                 example: 25477
 *               Verifier3EmployeeId:
 *                 type: integer
 *                 example: 25477
 *     responses:
 *       200:
 *         description: The Change Approver Request was successfully created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SyncDailyData'
 *       500:
 *         description: Some server error
 */
router.post('/', 
    sessionModule.middleware.authenticate(),
    SyncDailyDataController.syncDailyData
);


export default router;