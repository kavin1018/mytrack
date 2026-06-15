import * as express from 'express';
import sessionModule from '@modules/session';
import ChangeApproverRequestController from '@root/controllers/user/changeApproverRequestController';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     ChangeApproverRequest:
 *       type: object
 *       properties:
 *         ChangeApproverRequestId:
 *           type: string
 *           description: The auto-generated id of the Change Approver Request
 *         EmployeeId:
 *           type: integer
 *           description: Employee id of the Employee
 *         Verifier1EmployeeId:
 *           type: integer
 *           description: Employee id of the Verifier1
 *         Verifier2EmployeeId:
 *           type: integer
 *           description: Employee id of the Verifier2
 *         Verifier3EmployeeId:
 *           type: integer
 *           description: Employee id of the Verifier3
 *         ApproverEmployeeId:
 *           type: integer
 *           description: Employee id of the Approver
 *         ApproverEmployeeIds:
 *           type: string
 *           description: Employee ids of the approver
 *         ReferenceNo:
 *           type: string 
 *           description: Reference Number of the Change Approver Request
 *         Status:
 *           type: string 
 *           description: Status of the Change Approver Request
 *         CreatedBy:
 *           type: string
 *           description: Create by the Change Approver Request
 *         ModifiedBy:
 *           type: string
 *           description: Modified by the Change Approver Request
 *         CreatedDate:
 *           type: string
 *           description: Created Date of the Change Approver Request
 *         ModifiedDate:
 *           type: string
 *           description: Modified Date of the Change Approver Request
 *       example:
 *         ChangeApproverRequestId: 3
 *         EmployeeId: 282423
 *         ApproverEmployeeIds: 282423
 *         ApproverEmployeeId: 282423
 *         Verifier1EmployeeId: 282423
 *         Verifier2EmployeeId: 282423
 *         Verifier3EmployeeId: 282423
 *         ReferenceNo: EL2503-000123
 *         Status: Active
 *         CreatedBy: 1
 *         ModifiedBy: 1
 *         CreatedDate: 2021-05-21 05:01:01
 *         ModifiedDate: 2021-05-21 05:01:01
 */

/**
 * @swagger
 * tags:
 *   name: ChangeApproverRequest
 *   description: Change Approver Request management API
 */

/**
 * @swagger
 * /api/users/change-approver-request:
 *   get:
 *     summary: Get Change Approver Current Data
 *     tags: [ChangeApproverRequest]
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
 *                     ApproverEmployeeIds:
 *                       type: string
 *                       example: 854745,85421
 *                     ApproverEmployeeId:
 *                       type: integer
 *                       example: 854745
 *                     Verifier1EmployeeId:
 *                       type: integer
 *                       example: 854745
 *                     Verifier2EmployeeId:
 *                       type: integer
 *                       example: 854745
 *                     Verifier3EmployeeId:
 *                       type: integer
 *                       example: 854745
 *                     ReferenceNo:
 *                       type: string
 *                       example: IPC244578755
 *       404:
 *         description: No Change Approver data found
 *       500:
 *         description: Internal server error
 */

router.get('/', 
    sessionModule.middleware.authenticate(),
    ChangeApproverRequestController.getAllChangeApproverRequest
);

/**
 * @swagger
 * /api/users/change-approver-request/referenceNo:
 *   get:
 *     summary: Get Change Approver Request by Reference Number
 *     tags: [ChangeApproverRequest]
 *     parameters:
 *       - in: query
 *         name: ReferenceNo
 *         required: true
 *         schema:
 *           type: string
 *         description: Reference number of the change approver request
 *     responses:
 *       200:
 *         description: Change Approver request retrieved successfully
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
 *                   example: "Change Approver list retrieved successfully"
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     ReferenceNo:
 *                       type: string
 *                       example: "LB2408-1234-204"
 *                     EmployeeId:
 *                       type: integer
 *                       example: 282421
 *                     EmployeeName:
 *                       type: string
 *                       example: "Ahmad Wasim Talhah bin Md Said"
 *                     ApproverEmployeeId:
 *                       type: integer
 *                       example: 259056
 *                     ApproverEmployeeName:
 *                       type: string
 *                       example: "Samruzlan Bin Samah"
 *                     ApprovalStatus:
 *                       type: string
 *                       example: "Approved"
 *                     Comment:
 *                       type: string
 *                       example: ""
 *       404:
 *         description: No Change Approver request found
 *       500:
 *         description: Internal server error
 */

router.get('/referenceNo', 
    sessionModule.middleware.authenticate(),
    ChangeApproverRequestController.getChangeApproverRequestByReferenceNo
);

/**
 * @swagger
 * /api/users/change-approver-request/cancel/{id}:
 *   put:
 *     summary: Update the Change Approver Request by the id
 *     tags: [ChangeApproverRequest]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The Change Approver Request id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               Status:
 *                 type: string
 *                 example: "Active"
 *     responses:
 *       200:
 *         description: The answer option type was updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ChangeApproverRequest'
 *       404:
 *         description: The answer option type was not found
 *       500:
 *         description: Some error happened
 */
router.put('/cancel/:id', 
    sessionModule.middleware.authenticate(),
    ChangeApproverRequestController.updateChangeApproverRequestCancel
);

/**
 * @swagger
 * /api/users/change-approver-request/{id}:
 *   get:
 *     summary: Get the Change Approver Request by id
 *     tags: [ChangeApproverRequest]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The Change Approver Request id
 *     responses:
 *       200:
 *         description: The Change Approver Request description by id
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ChangeApproverRequest'
 *       404:
 *         description: The Change Approver Request was not found
 */

router.get('/:id', 
    sessionModule.middleware.authenticate(),
    ChangeApproverRequestController.getChangeApproverRequestById
);

/**
 * @swagger
 * /api/users/change-approver-request:
 *   post:
 *     summary: Create a new Change Approver Request
 *     tags: [ChangeApproverRequest]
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
 *               $ref: '#/components/schemas/ChangeApproverRequest'
 *       500:
 *         description: Some server error
 */
router.post('/', 
    sessionModule.middleware.authenticate(),
    ChangeApproverRequestController.createChangeApproverRequest
);

/**
 * @swagger
 * /api/users/change-approver-request/{id}:
 *   put:
 *     summary: Update the Change Approver Request by the id
 *     tags: [ChangeApproverRequest]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The change-approver-request id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               ApproverEmployeeIds:
 *                 type: string
 *                 example: 258745,21545
 *               ApproverEmployeeId:
 *                 type: integer
 *                 example: 258745,
 *               Verifier1EmployeeId:
 *                 type: integer
 *                 example: 258745
 *               Verifier2EmployeeId:
 *                 type: integer
 *                 example: 258745
 *               Verifier3EmployeeId:
 *                 type: integer
 *                 example: 258745
 *               ReferenceNo:
 *                 type: string
 *                 example: EL2505-000112
 *     responses:
 *       200:
 *         description: The change-approver-request was updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ChangeApproverRequest'
 *       404:
 *         description: The change-approver-request was not found
 *       500:
 *         description: Some error happened
 */
router.put('/:id', 
    sessionModule.middleware.authenticate(),
    ChangeApproverRequestController.updateChangeApproverRequest
);

/**
 * @swagger
 * /api/users/change-approver-request/status/{id}:
 *   put:
 *     summary: Update the Change Approver Request by the id
 *     tags: [ChangeApproverRequest]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The Change Approver Request id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               Status:
 *                 type: string
 *                 example: "Active"
 *     responses:
 *       200:
 *         description: The answer option type was updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ChangeApproverRequest'
 *       404:
 *         description: The answer option type was not found
 *       500:
 *         description: Some error happened
 */
router.put('/status/:id', 
    sessionModule.middleware.authenticate(),
    ChangeApproverRequestController.updateChangeApproverRequestStatus
);
/**
 * @swagger
 * /api/users/change-approver-request/{id}:
 *   delete:
 *     summary: Remove the Change Approver Request by id
 *     tags: [ChangeApproverRequest]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The Change Approver Request id
 *     responses:
 *       200:
 *         description: The Change Approver Request was deleted
 *       404:
 *         description: The Change Approver Request was not found
 */
router.delete('/:id', 
    sessionModule.middleware.authenticate(),
    ChangeApproverRequestController.deleteChangeApproverRequest
);



export default router;