import * as express from 'express';
import sessionModule from '@modules/session';
import UserController from '@root/controllers/userController';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       required:
 *         - EmployeeId
 *       properties:
 *         EmployeeId:
 *           type: string
 *           description: The id of the Employee
 *         EmployeeName:
 *           type: string
 *           description: The name of the Employee
 *         Type:
 *           type: string
 *           description: The type of the Employee
 *         Status:
 *           type: string 
 *           description: Status of the competency
 *         CreatedBy:
 *           type: string
 *           description: Create by the competency
 *         ModifiedBy:
 *           type: string
 *           description: Modified by the competency
 *         CreatedDate:
 *           type: string
 *           description: Created Date of the competency
 *         ModifiedDate:
 *           type: string
 *           description: Modified Date of the competency
 *       example:
 *         EmployeeId: 3
 *         EmployeeName: John
 *         Type: Admin
 *         Status: Active
 *         CreatedBy: 1
 *         ModifiedBy: 1
 *         CreatedDate: 2021-05-21 05:01:01
 *         ModifiedDate: 2021-05-21 05:01:01
 */

/**
 * @swagger
 * tags:
 *   name: User
 *   description: The users managing API
 */

  /**
 * @swagger
 * /api/user/{id}:
 *   get:
 *     summary: Get the user by id
 *     tags: [User]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The user id
 *     responses:
 *       200:
 *         description: The user description by id
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       404:
 *         description: The user was not found
 */

router.get('/:id', 
    sessionModule.middleware.authenticate(),
    UserController.getUserById
);




export default router;