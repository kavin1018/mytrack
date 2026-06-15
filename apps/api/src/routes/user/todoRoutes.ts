
import * as express from 'express';
import sessionModule from '@modules/session';
import ToDoController from '@root/controllers/user/todoController';

const router = express.Router({ mergeParams: true });
import multer from 'multer';

// Configure multer for initial upload (to a temporary folder)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, ''); // Specify the upload directory
  },
  filename: (req, file, cb) => {
    cb(null, file.originalname);
  }
});


const upload = multer({ storage });

/**
 * @swagger
 * components:
 *   schemas:
 *     To-Do:
 *       type: object
 *       properties:
 *         todoId:
 *           type: integer
 *           description: The unique identifier for the employee todo
 *         referenceNo:
 *           type: string
 *           description: The reference number for the leave request
 *         requestorName:
 *           type: string
 *           description: The name and ID of the requestor
 *         typeofRequest:
 *           type: string
 *           description: The type of request (e.g.,  Leave Request)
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
 * 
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
 *   name: To-Do
 *   description: The To-Do management API
 */

/**
 * @swagger
 * /api/users/todos:
 *   get:
 *     summary: Returns the list of all the leave to-do list
 *     tags: [To-Do]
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
 *       - in: query
 *         name: approvalStatus
 *         schema:
 *           type: string
 *         description: Approval Status of the Request
 *       - in: query
 *         name: referenceNo
 *         schema:
 *           type: string
 *         description: Filter by referenceNo 
 *     responses:
 *       200:
 *         description: The list of the leave To-Do List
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
 *                   example: To Do List retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 totalCount:
 *                   type: integer
 *                   example: 409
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
 *                       todoId:
 *                         type: integer
 *                         example: 64
 *                       referenceNo:
 *                         type: string
 *                         example: LB2408-1234-64
 *                       requestorName:
 *                         type: string
 *                         example: 488393 - ROHANEZUAN BIN YASIN
 *                       typeofRequest:
 *                         type: string
 *                         example: Leave Request
 *                       ageing:
 *                         type: integer
 *                         example: 3
 *                       modifiedDate:
 *                         type: string
 *                         format: date
 *                         example: 2024-08-12
 *                       approvalstatus:
 *                         type: string
 *                         example: Submitted
 */
router.get(
    '/',
    sessionModule.middleware.authenticate(),
    ToDoController.getAllToDoList
  );

/**
 * @swagger
 * /api/users/todos/detail/{TodoId}:
 *   get:
 *     summary: Retrieve details of a specific To-Do item by reference number
 *     tags: [To-Do]
 *     parameters:
 *       - in: path
 *         name: TodoId
 *         schema:
 *           type: string
 *         required: true
 *         description: Reference number of the To-Do item
 *     responses:
 *       200:
 *         description: Successful retrieval of To-Do item details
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
 *                   example: To Do List Details retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     todoId:
 *                       type: integer
 *                       example: 660
 *                     referenceNo:
 *                       type: string
 *                       example: LB2408-1234-660
 *                     requestorName:
 *                       type: string
 *                       example: 282411 - Mohd Anuar Fikri bin Sidek
 *                     requestorId:
 *                       type: integer
 *                       example: 282411
 *                     typeofRequest:
 *                       type: string
 *                       example: Leave Request
 *                     ageing:
 *                       type: integer
 *                       example: 5
 *                     modifiedDate:
 *                       type: string
 *                       format: date
 *                       example: 2024-08-23
 *                     approvalStatus:
 *                       type: string
 *                       example: Submitted
 *       400:
 *         description: Bad request - Invalid reference number
 *       404:
 *         description: To-Do item not found
 *       500:
 *         description: Internal server error
 */

router.get(
    '/data',
    sessionModule.middleware.authenticate(),
    ToDoController.TodoDataById
  );


/**
 * @swagger
 * /api/users/todos/status-count:
 *   get:
 *     summary: Returns the count of leave To-Do items based on status
 *     tags: [To-Do]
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
 *         description: Approval Status of the Request
 *       - in: query
 *         name: referenceNo
 *         schema:
 *           type: string
 *         description: Filter by referenceNo 
 *     responses:
 *       200:
 *         description: The count of leave To-Do items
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
 *                   example: To Do list Count retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                       example: 2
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
  ToDoController.getAllStatusCount
);

/**
 * @swagger
 * /api/users/todos/update-status/{id}:
 *   put:
 *     summary: Approves the leave request
 *     tags: [To-Do]
 *     parameters:
 *       - in: query
 *         name: TodoId
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the employee todo
 *     responses:
 *       200:
 *         description: To Do Request Approved successfully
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
 *                   example: To Do Request Approved successfully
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
 *       400:
 *         description: Bad request
 *       404:
 *         description: leave request not found
 *       500:
 *         description: Internal server error
 */
router.put(
    '/update-status/:id',
    sessionModule.middleware.authenticate(),
    ToDoController.updateToDoStatus
);

/**
 * @swagger
 * /api/users/todos/bulk-update:
 *   post:
 *     summary: Bulk update todo status for multiple todos
 *     tags: [To-Do]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ApprovalStatus
 *               - TodoIds
 *             properties:
 *               ApprovalStatus:
 *                 type: string
 *                 enum: [Approved, Rejected]
 *                 description: The approval status to set for the todos
 *                 example: "Approved"
 *               ApprovalStatusReason:
 *                 type: string
 *                 description: Reason for approval or rejection
 *                 example: "Request approved after review"
 *               TodoIds:
 *                 type: string
 *                 description: Comma-separated list of todo IDs
 *                 example: "1,2,3,4"
 *     responses:
 *       200:
 *         description: Bulk update completed successfully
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
 *                   example: "Bulk update completed"
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalProcessed:
 *                       type: integer
 *                       description: Total number of todos processed
 *                       example: 3
 *                     results:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           ReferenceNo:
 *                             type: string
 *                             description: Reference number of the processed todo
 *                             example: "LB2408-1234-64"
 *                           Status:
 *                             type: string
 *                             enum: [Success, Error]
 *                             description: Status of the operation for this todo
 *                             example: "Success"
 *                           Message:
 *                             type: string
 *                             description: Result message for this todo
 *                             example: "Todo Approved successfully"
 *       400:
 *         description: Bad request - invalid parameters
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "error"
 *                 message:
 *                   type: string
 *                   example: "At least one valid todo id is required"
 *                 statusCode:
 *                   type: integer
 *                   example: 400
 *       404:
 *         description: No todos found with the provided IDs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "error"
 *                 message:
 *                   type: string
 *                   example: "No todos found with the provided todo ids"
 *                 statusCode:
 *                   type: integer
 *                   example: 404
 *       500:
 *         description: Internal server error
 */
router.post(
  '/bulk-update',
  sessionModule.middleware.authenticate(),
  ToDoController.bulkUpdateToDoStatus
);



/**
 * @swagger
 * /api/users/todos/view:
 *   get:
 *     summary: Retrieve details of a leave
 *     tags: [To-Do]
 *     parameters:
 *       - in: query
 *         name: todoId
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the todo
 *     responses:
 *       200:
 *         description: To Do List retreived successfully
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
 *                   example: To Do List retreived successfully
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
    '/view',
    sessionModule.middleware.authenticate(),
    ToDoController.TodoView
);
/**
 * @swagger
 * /api/users/todos/data:
 *   get:
 *     summary: Retrieve details of a leave
 *     tags: [To-Do]
 *     parameters:
 *       - in: query
 *         name: todoId
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the todo
 *     responses:
 *       200:
 *         description: To Do List retreived successfully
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
 *                   example: To Do List retreived successfully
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
    ToDoController.TodoDetail
);



/**
 * @swagger
 * /api/users/todos/workflow:
 *   get:
 *     summary: Retrieve To Do workflow details of a leave
 *     tags: [To-Do]
 *     parameters:
 *       - in: query
 *         name: todoId
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the todo
 *       - in: query
 *         name: employeeId
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID of the Employee
 *       - in: query
 *         name: requestType
 *         schema:
 *           type: string
 *         required: true
 *         description: Type of the Request
 *       - in: query
 *         name: approverEmployeeId
 *         schema:
 *           type: integer
 *         required: true
 *         description: employee id of the approver
 *       - in: query
 *         name: referenceNo
 *         schema:
 *           type: string
 *         required: true
 *         description: Reference No of the Todo
 *     responses:
 *       200:
 *         description: To Do workflow details retrieved successfully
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
 *                   example: WorkFlow retreived successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     SubmitLeaveRequest:
 *                       type: object
 *                       properties:
 *                         Name:
 *                           type: string
 *                           example: "Mohd Anuar Fikri bin Sidek"
 *                         Date:
 *                           type: string
 *                           format: date
 *                           example: "2024-08-12"
 *                     LeaveApproval:
 *                       type: object
 *                       properties:
 *                         Date:
 *                           type: string
 *                           format: date
 *                           example: "1970-01-01"
 *       400:
 *         description: Bad request, invalid input
 *       404:
 *         description: The leave was not found
 */

router.get(
  '/workflow',
  sessionModule.middleware.authenticate(),
  ToDoController.LeaveWorkFlowToDoList
);

/**
 * @swagger
 * /api/users/todos/upload-files/{id}:
 *   post:
 *     summary: Upload files for a todo item
 *     tags: [To-Do]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Todo ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       200:
 *         description: Files uploaded successfully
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
 *                   example: Files uploaded successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     todoId:
 *                       type: integer
 *                       example: 1
 *                     fileInfoIds:
 *                       type: array
 *                       items:
 *                         type: integer
 *       400:
 *         description: Invalid input
 *       404:
 *         description: Todo not found
 */
router.post(
  '/upload-files/:id',
  sessionModule.middleware.authenticate(),
    upload.any(),
  ToDoController.uploadTodoFiles
);

/**
 * @swagger
 * /api/users/todos/file/{fileInfoId}:
 *   delete:
 *     summary: Delete a file by its ID and update related todo records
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
  ToDoController.deleteFileById
);

/**
 * @swagger
 * /api/users/todos/users/update-status-email/{id}:
 *   get:
 *     summary: Update todo status via email (unauthenticated)
 *     description: Updates the status of a todo item when accessed via email link (no authentication required)
 *     tags: [Todos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Numeric ID of the todo item to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ApprovalStatus
 *             properties:
 *               ApprovalStatus:
 *                 type: string
 *                 enum: [Approved, Rejected]
 *                 description: The new status to set for the todo item
 *               ApprovalStatusReason:
 *                 type: string
 *                 description: Optional reason for the status change
 *     responses:
 *       200:
 *         description: Todo status updated successfully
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
 *                   example: "Todo status updated successfully"
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     TodoId:
 *                       type: integer
 *                       example: 123
 *                     ReferenceNo:
 *                       type: string
 *                       example: "T-2023-001"
 *                     Status:
 *                       type: string
 *                       example: "Approved"
 *       400:
 *         description: Invalid ID or missing required fields
 *       404:
 *         description: Todo item not found
 *       500:
 *         description: Internal server error
 */
router.get(
  '/update-status-email',
  ToDoController.updateTodoStatusEmail
);
export default router;