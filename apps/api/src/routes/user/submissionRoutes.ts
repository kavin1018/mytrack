
import * as express from 'express';
import sessionModule from '@modules/session';
import SubmissionController from '@root/controllers/user/submissionController';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     Submission:
 *       type: object
 *       properties:
 *         todoId:
 *           type: integer
 *           description: The unique identifier for the employee todo
 *         referenceNo:
 *           type: string
 *           description: The reference number for the Leave request
 *         requestorName:
 *           type: string
 *           description: The name and ID of the requestor
 *         typeofRequest:
 *           type: string
 *           description: The type of request (e.g., Leave Request)
 *         ageing:
 *           type: integer
 *           description: The number of days since the request was made
 *         modifiedDate:
 *           type: string
 *           format: date
 *           description: The date when the request was last modified
 *         approvalstatus:
 *           type: string
 *           description: The current status of the approval process
 *       example:
 *         todoId: 64
 *         referenceNo: "LB2408-1234-64"
 *         requestorName: "488393 - ROHANEZUAN BIN YASIN"
 *         typeofRequest: "Leave Request"
 *         ageing: 3
 *         modifiedDate: "2024-08-12"
 *         approvalstatus: "Submitted"
 *     LeaveRequestResponse:
 *       type: object
 *       properties:
 *         status:
 *           type: string
 *           example: "success"
 *         message:
 *           type: string
 *           example: "Leave Request retrieved successfully"
 *         statusCode:
 *           type: integer
 *           example: 200
 *         data:
 *           type: object
 *           properties:
 *             data:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/LeaveRequest'
 *             page:
 *               type: integer
 *               example: 1
 *             totalPages:
 *               type: integer
 *               example: 1
 *             totalItems:
 *               type: integer
 *               example: 1
 */

/**
 * @swagger
 * tags:
 *   name: Submission
 *   description: The Submission management API
 */


/**
 * @swagger
 * /api/users/submissions/list:
 *   get:
 *     summary: Returns the list of all the leave submission list
 *     tags: [Submission]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number for pagination
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *         description: Number of items per page
 *       - in: query
 *         name: keyword
 *         schema:
 *           type: string
 *         description: Keyword to search in the list
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *         description: Field to sort by
 *       - in: query
 *         name: orderBy
 *         schema:
 *           type: string
 *         description: Sort order (asc or desc)
 *     responses:
 *       200:
 *         description: The list of the leave Submission List
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Submission List retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       leaveId:
 *                         type: integer
 *                         example: 511
 *                       referenceNo:
 *                         type: string
 *                         example: PM10000511
 *                       department:
 *                         type: string
 *                         example: MQA-MBUC - Quality Assurance & Control
 *                       programName:
 *                         type: string
 *                         example: Campaign 2024 September
 *                       programDate:
 *                         type: string
 *                         example: 2024-09-01 - 2024-09-30
 *                       approvalStatus:
 *                         type: string
 *                         example: Rejected
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get(
    '/list',
    sessionModule.middleware.authenticate(),
    SubmissionController.getAllSubmissionList
);
/**
 * @swagger
 * /api/users/submissions/detail:
 *   get:
 *     summary: Retrieve details of a specific leave submission by reference number
 *     tags: [Submission]
 *     parameters:
 *       - in: query
 *         name: ReferenceNo
 *         schema:
 *           type: string
 *         required: true
 *         description: Reference number of the submission
 *         example: LB2408-1234-656
 *     responses:
 *       200:
 *         description: Successful retrieval of submission details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Submission List retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     leaveId:
 *                       type: integer
 *                       example: 951
 *                     referenceNo:
 *                       type: string
 *                       example: LB2408-1234-656
 *                     department:
 *                       type: string
 *                       example: APPT-HEO-Construction-Testing & Commissioning
 *                     programName:
 *                       type: string
 *                       example: Independence Program
 *                     programDate:
 *                       type: string
 *                       example: 2024-08-22 - 2024-08-31
 *                     approvalStatus:
 *                       type: string
 *                       example: Cancelled
 *       400:
 *         description: Bad request - Invalid reference number
 *       401:
 *         description: Unauthorized - User not authenticated
 *       404:
 *         description: Submission not found
 *       500:
 *         description: Internal server error
 */
router.get(
    '/detail',
    sessionModule.middleware.authenticate(),
    SubmissionController.getDetailByRefNo
);

/**
 * @swagger
 * /api/users/submissions:
 *   get:
 *     summary: Returns the overall list of submissions
 *     tags: [Submission]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number for pagination
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *         description: Number of items per page
 *       - in: query
 *         name: keyword
 *         schema:
 *           type: string
 *         description: Keyword to search in the list
 *     responses:
 *       200:
 *         description: The overall list of submissions
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Submission List retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 totalCount:
 *                   type: integer
 *                   example: 12
 *                 query:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     pageSize:
 *                       type: integer
 *                       example: 10
 *                     keyword:
 *                       type: string
 *                       nullable: true
 *                     sortBy:
 *                       type: string
 *                       example: EmployeeId
 *                     orderBy:
 *                       type: string
 *                       example: desc
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       Application:
 *                         type: string
 *                         example: myPMS
 *                       ReferenceNo:
 *                         type: string
 *                         example: LB2408-1234-656
 *                       RequestorName:
 *                         type: string
 *                         example: Mohd Anuar Fikri bin Sidek
 *                       CostAllocation:
 *                         type: string
 *                         example: ""
 *                       UpdatedOn:
 *                         type: string
 *                         example: 2024/08/23
 *                       Status:
 *                         type: string
 *                         example: Cancelled
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */

router.get(
    '/',
    sessionModule.middleware.authenticate(),
    SubmissionController.getOverallSubmissionList
);

/**
 * @swagger
 * /api/users/submissions/status-count:
 *   get:
 *     summary: Returns the count of submissions by status
 *     tags: [Submission]
 *     parameters:
 *       - in: query
 *         name: employeeId
 *         schema:
 *           type: string
 *         required: true
 *         description: Employee ID to filter the count
 *       - in: query
 *         name: approvalStatus
 *         schema:
 *           type: string
 *         description: Filter by approval status (optional)
 *     responses:
 *       200:
 *         description: The count of submissions by status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Submission List Count retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                       example: 12
 *                     status:
 *                       type: string
 *                       example: All
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get(
    '/status-count',
    sessionModule.middleware.authenticate(),
    SubmissionController.getAllStatusCount
  );



/**
 * @swagger
 * /api/users/submissions/update-status/{id}:
 *   put:
 *     summary: update status of the Submission list
 *     tags: [Submission]
 *     parameters:
 *       - in: query
 *         name: LeaveId
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the leave request to approve
 *     responses:
 *       200:
 *         description: Submission  Request Approved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Submission  Request Approved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     LeaveId:
 *                       type: integer
 *                       example: 511
 *                     ReferenceNo:
 *                       type: string
 *                       example: PM10000511
 *                     EmployeeId:
 *                       type: integer
 *                       example: 488393
 *                     ApprovalStatus:
 *                       type: string
 *                       example: Approved
 *                     Conclusion:
 *                       type: string
 *                       nullable: true
 *                     AreaOfStrength:
 *                       type: string
 *                       nullable: true
 *                     NeedsDevelopment:
 *                       type: string
 *                       nullable: true
 *                     Status:
 *                       type: string
 *                       example: Active
 *                     CreatedBy:
 *                       type: integer
 *                       example: 0
 *                     ModifiedBy:
 *                       type: integer
 *                       example: 0
 *                     CreatedDate:
 *                       type: string
 *                       format: date-time
 *                       example: 2024-08-07T06:07:42.923Z
 *                     ModifiedDate:
 *                       type: string
 *                       format: date-time
 *                       example: 2024-08-15T17:30:01.276Z
 *                     ApproverEmployeeId:
 *                       type: integer
 *                       example: 0
 *                     ApproverRole:
 *                       type: string
 *                       nullable: true
 *                     ApproveStatusReason:
 *                       type: string
 *                       nullable: true
 *                     ApprovalDate:
 *                       type: string
 *                       format: date-time
 *                       nullable: true
 *                     RequestType:
 *                       type: string
 *                       example: Leave Approval
 *                     IsSuperior:
 *                       type: integer
 *                       example: 0
 *       400:
 *         description: Bad request
 *       404:
 *         description:  leave request not found
 *       500:
 *         description: Internal server error
 */
router.put(
    '/update-status/:id',
    sessionModule.middleware.authenticate(),
    SubmissionController.updateSubmissionStatus
);





/**
 * @swagger
 * /api/users/submissions/workflow:
 *   get:
 *     summary: Retrieve details of a leave
 *     tags: [Submission]
 *     parameters:
 *       - in: query
 *         name: submissionId
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the submission to retrieve
 *       - in: query
 *         name: referenceNo
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the reference
 *     responses:
 *       200:
 *         description: Submission  List retreived successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Submission  List retreived successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     StaffName:
 *                       type: string
 *                       example: "261147 - Farahani binti Mohd Asnan"
 *                     Application:
 *                       type: string
 *                       example: "myPMS"
 *                     typeOfRequest:
 *                       type: string
 *                       example: "Leave Request"
 *                     chargeTo:
 *                       type: string
 *                       example: "Farahani binti Mohd Asnan"
 *                     ageing:
 *                       type: integer
 *                       example: 0
 *                     updatedOn:
 *                       type: string
 *                       format: date
 *                       example: "2024-07-25"
 *       400:
 *         description: Bad request, invalid input
 *       404:
 *         description: The leave was not found
 */

router.get(
    '/workflow',
    sessionModule.middleware.authenticate(),
    SubmissionController.submissionWorkflow
);

/**
 * @swagger
 * /api/users/submissions/data:
 *   get:
 *     summary: Retrieve details of a leave
 *     tags: [Submission]
 *     parameters:
 *       - in: query
 *         name: LeaveId
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the leave to retrieve
 *     responses:
 *       200:
 *         description: Submission  List retreived successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Submission  List retreived successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     StaffName:
 *                       type: string
 *                       example: "261147 - Farahani binti Mohd Asnan"
 *                     Application:
 *                       type: string
 *                       example: "myPMS"
 *                     typeOfRequest:
 *                       type: string
 *                       example: "Leave Request"
 *                     chargeTo:
 *                       type: string
 *                       example: "Farahani binti Mohd Asnan"
 *                     ageing:
 *                       type: integer
 *                       example: 0
 *                     updatedOn:
 *                       type: string
 *                       format: date
 *                       example: "2024-07-25"
 *       400:
 *         description: Bad request, invalid input
 *       404:
 *         description: The leave was not found
 */

router.get(
    '/data',
    sessionModule.middleware.authenticate(),
    SubmissionController.SubmissionDetail
);
/**
 * @swagger
 * /api/users/submissions/delete:
 *   get:
 *     summary: Retrieve details of a leave
 *     tags: [Submission]
 *     parameters:
 *       - in: query
 *         name: LeaveId
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the leave to retrieve
 *     responses:
 *       200:
 *         description: Submission  List retreived successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Submission  List retreived successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     StaffName:
 *                       type: string
 *                       example: "261147 - Farahani binti Mohd Asnan"
 *                     Application:
 *                       type: string
 *                       example: "myPMS"
 *                     typeOfRequest:
 *                       type: string
 *                       example: "Leave Request"
 *                     chargeTo:
 *                       type: string
 *                       example: "Farahani binti Mohd Asnan"
 *                     ageing:
 *                       type: integer
 *                       example: 0
 *                     updatedOn:
 *                       type: string
 *                       format: date
 *                       example: "2024-07-25"
 *       400:
 *         description: Bad request, invalid input
 *       404:
 *         description: The leave was not found
 */

router.delete(
    '/delete',
    sessionModule.middleware.authenticate(),
    SubmissionController.submissionDelete
);


/**
 * @swagger
 * /api/users/submissions/reset-to-draft:
 *   post:
 *     summary: Revert an approved submission back to draft
 *     tags: [Submission]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - submissionId
 *             properties:
 *               submissionId:
 *                 type: integer
 *                 description: SubmissionId of the approved submission to revert
 *                 example: 12345
 *     responses:
 *       200:
 *         description: Submission reverted to Draft successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Submission reverted to Draft successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     referenceNo:
 *                       type: string
 *                       example: "LB2408-1234-656"
 *                     approvalStatus:
 *                       type: string
 *                       example: "Draft"
 *                     approvalDate:
 *                       type: string
 *                       nullable: true
 *       400:
 *         description: Bad request - Submission Id is required
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Approved submission not found or already reverted
 *       500:
 *         description: Internal server error
 */
router.post(
  '/reset-to-draft',
  sessionModule.middleware.authenticate(),
  SubmissionController.resetToDraft
);

/**
 * @swagger
 * /api/users/submissions/file/{fileInfoId}:
 *   delete:
 *     summary: Delete a file by its ID and update related DailyTrack records
 *     tags: [Submissions]
 *     parameters:
 *       - in: path
 *         name: fileInfoId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Numeric ID of the file to delete
 *     responses:
 *       200:
 *         description: File deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 data:
 *                   type: object
 *                   properties:
 *                     fileInfoId:
 *                       type: integer
 *                       example: 123
 *       400:
 *         description: Invalid file ID provided
 *       500:
 *         description: Internal server error
 */
router.delete(
  '/file/:fileInfoId',
  sessionModule.middleware.authenticate(),
  SubmissionController.deleteFileById
);

export default router;