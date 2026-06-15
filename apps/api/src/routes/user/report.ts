import * as express from 'express';
import sessionModule from '@modules/session';
import ReportUserController from '@root/controllers/user/report';

const router = express.Router({ mergeParams: true });

// Apply to your route

/**
 * @swagger
 * /api/users/report/deduction-payback:
 *   get:
 *     summary: Retrieve a list of email templates
 *     tags: [Report]
 *     responses:
 *       200:
 *         description: A list of email templates
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/report'
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get(
  '/deduction-payback',
  sessionModule.middleware.authenticate(),
  ReportUserController.getdeductionpaybackuser
);

/**
 * @swagger
 * /api/users/report/attendance-user:
 *   get:
 *     summary: Get attendance records (scoped to logged-in user unless EmployeeIds provided)
 *     tags: [Report]
 *     parameters:
 *       - in: query
 *         name: keyword
 *         schema: { type: string }
 *       - in: query
 *         name: EmployeeIds
 *         description: Comma-separated employee IDs (overrides logged-in user)
 *         schema: { type: string, example: "123,456" }
 *       - in: query
 *         name: Division
 *         schema: { type: string }
 *       - in: query
 *         name: CostCenter
 *         schema: { type: string, example: "CC001 - Cost Center Name" }
 *       - in: query
 *         name: EmployeeStatus
 *         schema: { type: string, enum: [Active, Inactive] }
 *       - in: query
 *         name: EmployeeType
 *         description: Comma-separated; accepts labels (permanent, contract, mso) or codes (P, Z, C)
 *         schema: { type: string, example: "permanent, mso" }
 *       - in: query
 *         name: LeaveTravelType
 *         schema: { type: string }
 *       - in: query
 *         name: LeaveTravelStatus
 *         schema: { type: string }
 *       - in: query
 *         name: TAStatus
 *         schema: { type: string }
 *       - in: query
 *         name: IsCompleted
 *         schema: { type: string }
 *       - in: query
 *         name: FromDate
 *         schema: { type: string, format: date, example: "2025-01-01" }
 *       - in: query
 *         name: ToDate
 *         schema: { type: string, format: date, example: "2025-01-31" }
 *       - in: query
 *         name: DayStatus
 *         schema: { type: string }
 *       - in: query
 *         name: ExcludeOffDay
 *         schema: { type: string, enum: ["0","1"], example: "1" }
 *       - in: query
 *         name: TravelId
 *         schema: { type: integer }
 *       - in: query
 *         name: TravelTypeIds
 *         description: Comma-separated numbers
 *         schema: { type: string, example: "1,2,3" }
 *       - in: query
 *         name: LeaveId
 *         schema: { type: integer }
 *       - in: query
 *         name: LeaveTypeIds
 *         description: Comma-separated numbers
 *         schema: { type: string, example: "10,11" }
 *       - in: query
 *         name: TravelTypeStatus
 *         schema: { type: string }
 *       - in: query
 *         name: LeaveTypeStatus
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, example: 1 }
 *       - in: query
 *         name: pageSize
 *         schema: { type: integer, example: 20 }
 *       - in: query
 *         name: sortBy
 *         schema: { type: string, example: "Date" }
 *       - in: query
 *         name: orderBy
 *         schema: { type: string, enum: [asc, desc], example: "desc" }
 *     responses:
 *       200:
 *         description: Successful response
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get(
  '/attendance-user',
  sessionModule.middleware.authenticate(),
  ReportUserController.getattendanceuser
);

export default router;
