import * as express from 'express';
import sessionModule from '@modules/session';
import MyTimesheetController, { requireMytimesheetToken } from '@root/controllers/user/mytimesheetController';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * tags:
 *   name: MyTimesheet
 *   description: Employee timesheet API
 */

/**
 * @swagger
 * /api/user/mytimesheet:
 *   get:
 *     summary: Get employee timesheet data for a date range
 *     tags: [MyTimesheet]
 *     parameters:
 *       - in: query
 *         name: date
 *         required: true
 *         type: string
 *         description: Date range in format dd/mm/yyyy-dd/mm/yyyy (e.g., 16/10/2025-30/10/2025)
 *         example: 16/10/2025-30/10/2025
 *       - in: query
 *         name: employeeId
 *         required: true
 *         type: integer
 *         description: Employee ID to fetch timesheet for
 *         example: 12345
 *     responses:
 *       200:
 *         description: Timesheet data retrieved successfully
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
 *                   example: "Mytimesheet data retrieved successfully"
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 totalCount:
 *                   type: integer
 *                   example: 4
 *                   description: Total number of timesheet records
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       Date:
 *                         type: string
 *                         example: "16/10/2025"
 *                       Day:
 *                         type: string
 *                         example: "Monday"
 *                       OTimeIn:
 *                         type: string
 *                         example: "08:00"
 *                       OTimeOut:
 *                         type: string
 *                         example: "17:00"
 *                       OStatus:
 *                         type: string
 *                         example: "Present"
 *                       UTimeIn:
 *                         type: string
 *                         example: "08:00"
 *                       UTimeOut:
 *                         type: string
 *                         example: "17:00"
 *                       OutDate:
 *                         type: string
 *                         example: ""
 *                       TAStatus:
 *                         type: string
 *                         example: "Approved"
 *                       IsCompleted:
 *                         type: number
 *                         example: 1
 *                       Reason:
 *                         type: string
 *                         example: ""
 *                       Justification:
 *                         type: string
 *                         example: ""
 *                       IsRestDay:
 *                         type: integer
 *                         example: 0
 *                       EmpNo:
 *                         type: string
 *                         example: "EMP001"
 *                       EmpName:
 *                         type: string
 *                         example: "John Doe"
 *                       Status:
 *                         type: integer
 *                         example: 104
 *       400:
 *         description: Invalid date format, missing date parameter, or invalid employeeId
 *       500:
 *         description: Internal server error
 */

router.get(
  '/',
  requireMytimesheetToken,
  MyTimesheetController.getMyTimesheet
);

export default router;

