import * as express from 'express';
import sessionModule from '@modules/session';
import DepartmentController from '@root/controllers/departments';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     Department:
 *       type: object
 *       required:
 *         - DepartmentName
 *       properties:
 *         DepartmentId:
 *           type: string
 *           description: The auto-generated id of the department
 *         DepartmentName:
 *           type: string
 *           description: Department Name of the department
 *         Status:
 *           type: string 
 *           description: Status of the department
 *         CreatedBy:
 *           type: string
 *           description: Create by the department
 *         ModifiedBy:
 *           type: string
 *           description: Modified by the department
 *         CreatedDate:
 *           type: string
 *           description: Created Date of the department
 *         ModifiedDate:
 *           type: string
 *           description: Modified Date of the department
 *       example:
 *         DepartmentId: 3
 *         DepartmentName: Electrical
 *         Status: Active
 *         CreatedBy: 1
 *         ModifiedBy: 1
 *         CreatedDate: 2021-05-21 05:01:01
 *         ModifiedDate: 2021-05-21 05:01:01
 */

/**
 * @swagger
 * tags:
 *   name: Department
 *   description: The departments managing API
 */

/**
 * @swagger
 * /api/departments:
 *   get:
 *     summary: Returns the list of all the departments
 *     tags: [Department]
 *     responses:
 *       200:
 *         description: The list of the departments
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Department'
 */
router.get(
  '/',
  sessionModule.middleware.authenticate(),
  DepartmentController.getAllDepartments
);

/**
 * @swagger
 * /api/departments/{id}:
 *   get:
 *     summary: Get the department by id
 *     tags: [Department]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The department id
 *     responses:
 *       200:
 *         description: The department description by id
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Department'
 *       404:
 *         description: The department was not found
 */

router.get('/:id', 
    sessionModule.middleware.authenticate(),
    DepartmentController.getDepartmentById
);

export default router;