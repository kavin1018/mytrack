import * as express from 'express';
import DelegationController from '@root/controllers/delegationController';
import sessionModule from '@modules/session';
const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     Delegation:
 *       type: object
 *       properties:
 *         Id:
 *           type: number
 *           description: Id of the Delegation
 *         EmployeeId:
 *           type: number
 *           description: Employee Id of the Delegation
 *         DelegatedTo:
 *           type: number
 *           description: Delegated To of the Delegation
 *         AppId:
 *           type: string
 *           description: App Id of the Delegation
 *         CostAllocationName:
 *           type: string
 *           description: Cost Allocation Name of the Delegation
 *         ReferenceNo:
 *           type: string
 *           description: Reference Number of the Delegation
 *         PeriodStartAt:
 *           type: date
 *           description: Start Date of the Delegation
 *         PeriodEndAt:
 *           type: date
 *           description: End Date of the Delegation
 *         HiddenFromAuditTrail:
 *           type: number
 *           description: Is Hidden from the Audit Trial
 *         Active:
 *           type: number
 *           description: Active Status of the Delegation
 *         UpdatedBy:
 *           type: number
 *           description: Employee Id of the Updated Delegation
 *         CreatedBy:
 *           type: number
 *           description: Employee Id of the Created Delegation
 *         UpdatedAt:
 *           type: date
 *           description: Date Time of the Updated Delegation
 *         CreatedAt:
 *           type: date
 *           description: Date Time of the Created Delegation
 *       example:
 *         Id: 121356
 *         EmployeeId: 121545
 *         DelegatedTo: 121546
 *         AppId: eTA
 *         CostAllocationName: ABC
 *         ReferenceNo: MIH2025-12154
 *         PeriodStartAt: 2025-12-12
 *         PeriodEndAt: 2025-12-20
 *         HiddenFromAuditTrail: 1
 *         Active: 1
 *         CreatedBy: 124545
 *         UpdatedBy: 124545
 *         CreatedAt: 2025-12-25 00:00:00
 *         UpdatedAt: 2025-12-25 00:00:00
 */   

/**
 * @swagger
 * tags:
 *   name: Delegation
 *   description: The Delegation list API
 */

/**
 * @swagger
 * /api/delegation:
 *   get:
 *     summary: Returns the list of all the Delegations
 *     tags: [Delegation]
 *     responses:
 *       200:
 *         description: The list of the Delegations
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Delegation'
 */

router.get('/',
    DelegationController.getDelegations
);


/**
 * @swagger
 * /api/delegation:
 *   post:
 *     summary: Create the Delegations
 *     tags: [Delegation]
 *     responses:
 *       200:
 *         description: The created the Delegations
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Delegation'
 */

router.post('/',
    DelegationController.createDelegations
);


export default router;
