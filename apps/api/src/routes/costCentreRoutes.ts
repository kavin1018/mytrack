import * as express from 'express';
import sessionModule from '@modules/session';
import CostCentreController from '@root/controllers/costCentreController';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     CostCentre:
 *       type: object
 *       properties:
 *         CostCentreId:
 *           type: string
 *           description: The auto-generated id of the cost centre
 *         CostCentreCode:
 *           type: string
 *           description: cost centre code of the cost centre
 *         DepartmentCode:
 *           type: string
 *           description: Department code of the cost centre
 *         Description:
 *           type: string
 *           description: Description of the cost centre
 *         Status:
 *           type: string 
 *           description: Status of the cost centre
 *         CreatedBy:
 *           type: string
 *           description: Create by the cost centre
 *         ModifiedBy:
 *           type: string
 *           description: Modified by the cost centre
 *         CreatedDate:
 *           type: string
 *           description: Created Date of the cost centre
 *         ModifiedDate:
 *           type: string
 *           description: Modified Date of the cost centre
 *       example:
 *         CostCentreId: 3
 *         CostCentreCode: AA
 *         Description: SALES
 *         DepartmentCode: E
 *         Status: Active
 *         CreatedBy: 1
 *         ModifiedBy: 1
 *         CreatedDate: 2021-05-21 05:01:01
 *         ModifiedDate: 2021-05-21 05:01:01
 */

/**
 * @swagger
 * tags:
 *   name: CostCentre
 *   description: The Cost Centre managing API
 */

/**
 * @swagger
 * /api/cost-centres:
 *   get:
 *     summary: Returns the list of all the Cost Centre
 *     tags: [CostCentre]
 *     responses:
 *       200:
 *         description: The list of the cost centre
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/CostCentre'
 */
router.get(
  '/',
  sessionModule.middleware.authenticate(),
  CostCentreController.getAllCostCentres
);


/**
 * @swagger
 * /api/cost-centres/all:
 *   get:
 *     summary: Returns the list of all the Cost Centre without pagination
 *     tags: [CostCentre]
 *     responses:
 *       200:
 *         description: The list of the cost centre
 */
router.get(
  '/all',
  sessionModule.middleware.authenticate(),
  CostCentreController.getAllCostCentresWithoutPagination
);

/**
 * @swagger
 * /api/cost-centres/employees:
 *   get:
 *     summary: Get employees with their cost centre details
 *     tags: [CostCentre]
 *     parameters:
 *       - in: query
 *         name: sapdName
 *         schema:
 *           type: string
 *         required: false
 *         description: Filter employees by SAPD name
 *     responses:
 *       200:
 *         description: List of employees with cost centre details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 message:
 *                   type: string
 *                 statusCode:
 *                   type: integer
 *                 totalCount:
 *                   type: integer
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       CostCentreCode:
 *                         type: string
 *                       CostCentre:
 *                         type: string
 *                       Department:
 *                         type: string
 */
router.get(
  '/employees',
  sessionModule.middleware.authenticate(),
  CostCentreController.getEmployeeWithCostCentre
);

/**
 * @swagger
 * /api/cost-centres/{id}:
 *   get:
 *     summary: Get the cost centre by id
 *     tags: [CostCentre]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The cost centre id
 *     responses:
 *       200:
 *         description: The cost centre description by id
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CostCentre'
 *       404:
 *         description: The cost centre was not found
 */

router.get('/:id', 
    sessionModule.middleware.authenticate(),
    CostCentreController.getCostCentreById
);

export default router;