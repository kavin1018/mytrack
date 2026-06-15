import * as express from 'express';
import sessionModule from '@modules/session';
import EmployeeRoleController from '@root/controllers/admin/employeeRole';
import { Request, Response, NextFunction } from 'express';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     EmployeeRole:
 *       type: object
 *       required:
 *         - Name
 *       properties:
 *         EmployeeRoleId:
 *           type: integer
 *           description: The auto-generated ID of the COBE entry
 *         Name:
 *           type: string
 *           description: The type of employment (e.g., Full-Time, Test)
 *         Type:
 *           type: integer
 *           description: The ID representing the declaration type
 *         Address:
 *           type: integer
 *           description: The ID representing the declaration type
 *         EmployeeRoleFormatId:
 *           type: integer
 *           description: The ID representing the declaration type
 *         Status:
 *           type: string
 *           description: The status of the COBE entry (e.g., Active, Inactive)
 *         CreatedBy:
 *           type: integer
 *           description: ID of the user who created the COBE entry
 *         ModifiedBy:
 *           type: integer
 *           description: ID of the user who last modified the COBE entry
 *         CreatedDate:
 *           type: string
 *           format: date-time
 *           description: The date and time the COBE entry was created
 *         ModifiedDate:
 *           type: string
 *           format: date-time
 *           description: The date and time the COBE entry was last modified
 *       example:
 *         EmployeeRoleId: 1
 *         Name: Test
 *         Department: Test
 *         Description: Test
 *         EmployeeId: 12345
 *         Status: Active
 *         CreatedBy: 282424
 *         ModifiedBy: 282424
 *         CreatedDate: "2024-10-28T19:20:57Z"
 *         ModifiedDate: "2024-10-28T19:20:57Z"
 */

/**
 * @swagger
 * tags:
 *   - name: EmployeeRole
 *     description: API for managing EmployeeRole entries
 */

/**
 * @swagger
 * /api/admin/employee-role:
 *   get:
 *     summary: Retrieve all EmployeeRole entries
 *     tags: [EmployeeRole]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         required: false
 *         description: Page number for pagination
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *         required: false
 *         description: Number of items per page
 *       - in: query
 *         name: keyword
 *         schema:
 *           type: string
 *         required: false
 *         description: Filter results by keyword across all fields
 *     responses:
 *       200:
 *         description: A list of COBE entries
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
 *                   example: EmployeeRole retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 201
 *                 data:
 *                   $ref: '#/components/schemas/employee-role'
 */
router.get(
  '/',
  sessionModule.middleware.authenticate(),
  EmployeeRoleController.getAllEmployeeRole
);


/**
 * @swagger
 * /api/admin/employee-role/{id}:
 *   get:
 *     summary: Retrieve a EmployeeRole entry by ID
 *     tags: [EmployeeRole]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID of the EmployeeRole entry to retrieve
 *     responses:
 *       200:
 *         description: The EmployeeRole entry retrieved successfully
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
 *                   example: EmployeeRole retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 201
 *                 data:
 *                   type: object
 *                   properties:
 *                     EmployeeRoleId:
 *                       type: integer
 *                       example: 2
 *                     Name:
 *                       type: string
 *                       example: Test
 *                     Department:
 *                       type: string
 *                       example: Test
 *                     Description:
 *                       type: string
 *                       example: Test
 *                     EmployeeId:
 *                       type: integer
 *                       example: 12345
 *                     Status:
 *                       type: string
 *                       example: Active
 *                     CreatedBy:
 *                       type: integer
 *                       example: 282424
 *                     ModifiedBy:
 *                       type: integer
 *                       example: 0
 *                     CreatedDate:
 *                       type: string
 *                       format: date-time
 *                       example: "2024-10-28T19:20:57.000Z"
 *                     ModifiedDate:
 *                       type: string
 *                       format: date-time
 *                       example: "2024-10-28T19:20:57.000Z"
 *       404:
 *         description: EmployeeRole entry not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: failed
 *                 message:
 *                   type: string
 *                   example: EmployeeRole not found
 *                 statusCode:
 *                   type: integer
 *                   example: 404
 *                 error:
 *                   type: string
 *                   example: Not found
 */
router.get(
  '/:id',
  sessionModule.middleware.authenticate(),
  EmployeeRoleController.getEmployeeRoleById
);

/**
 * @swagger
 * /api/admin/employee-role:
 *   post:
 *     summary: Create a new EmployeeRole entry
 *     tags: [EmployeeRole]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               Name:
 *                 type: string
 *                 description: The type of employment (e.g., Test)
 *                 example: Test
 *               Department:
 *                 type: string
 *                 description: The type of employment (e.g., Test)
 *                 example: Test
 *               Description:
 *                 type: string
 *                 description: The type of employment (e.g., Test)
 *                 example: Test
 *               EmployeeId:
 *                 type: string
 *                 description: The type of employment (e.g., 12345)
 *                 example: Test
 *     responses:
 *       201:
 *         description: The EmployeeRole entry was successfully created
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
 *                   example: EmployeeRole Created Successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 201
 *                 data:
 *                   type: object
 *                   properties:
 *                     EmployeeRoleId:
 *                       type: integer
 *                       example: 2
 *                     Name:
 *                       type: string
 *                       example: Test
 *                     Department:
 *                       type: string
 *                       example: Test
 *                     Description:
 *                       type: string
 *                       example: Test
 *                     EmployeeId:
 *                       type: integer
 *                       example: 12345
 *                     Status:
 *                       type: string
 *                       example: Active
 *                     CreatedBy:
 *                       type: integer
 *                       example: 282424
 *                     CreatedDate:
 *                       type: string
 *                       format: date-time
 *                       example: "2024-10-28T19:20:57.000Z"
 *                     ModifiedDate:
 *                       type: string
 *                       format: date-time
 *                       example: "2024-10-28T19:20:57.000Z"
 *       500:
 *         description: Some server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: failed
 *                 message:
 *                   type: string
 *                   example: Internal server error
 *                 statusCode:
 *                   type: integer
 *                   example: 500
 */
router.post('/', 
  sessionModule.middleware.authenticate(),
  EmployeeRoleController.createEmployeeRole
);


/**
 * @swagger
 * /api/admin/employee-role/{id}:
 *   put:
 *     summary: Update an existing EmployeeRole entry
 *     tags: [EmployeeRole]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the EmployeeRole entry to update
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               Name:
 *                 type: string
 *                 description: The type of employment (e.g., Test)
 *                 example: Test
 *               Department:
 *                 type: string
 *                 description: The type of employment (e.g., Test)
 *                 example: Test
 *               Description:
 *                 type: string
 *                 description: The type of employment (e.g., Test)
 *                 example: Test
 *               EmployeeId:
 *                 type: string
 *                 description: The type of employment (e.g., 12345)
 *     responses:
 *       200:
 *         description: The EmployeeRole entry was successfully updated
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
 *                   example: EmployeeRole updated successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     EmployeeRoleId:
 *                       type: integer
 *                       example: 2
 *                     Name:
 *                       type: string
 *                       example: Test
 *                     Department:
 *                       type: string
 *                       example: Test
 *                     Description:
 *                       type: string
 *                       example: Test
 *                     EmployeeId:
 *                       type: integer
 *                       example: 12345
 *                     Status:
 *                       type: string
 *                       example: Active
 *                     CreatedBy:
 *                       type: integer
 *                       example: 282424
 *                     CreatedDate:
 *                       type: string
 *                       format: date-time
 *                       example: "2024-10-28T19:20:57.000Z"
 *                     ModifiedDate:
 *                       type: string
 *                       format: date-time
 *                       example: "2024-10-28T19:20:57.000Z"
 *       500:
 *         description: Some server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: failed
 *                 message:
 *                   type: string
 *                   example: Internal server error
 *                 statusCode:
 *                   type: integer
 *                   example: 500
 */

router.put('/:id', 
  sessionModule.middleware.authenticate(),
  EmployeeRoleController.updateEmployeeRole
);

/**
 * @swagger
 * /api/admin/employee-role/status/{id}:
 *   put:
 *     summary: Update the employee role by the id
 *     tags: [EmployeeRole]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The employee role id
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
 *               $ref: '#/components/schemas/EmployeeRole'
 *       404:
 *         description: The answer option type was not found
 *       500:
 *         description: Some error happened
 */
router.put('/status/:id', 
    sessionModule.middleware.authenticate(),
    EmployeeRoleController.updateEmployeeRoleStatus
);

/**
 * @swagger
 * /api/admin/employee-role/{id}:
 *   delete:
 *     summary: Delete an existing EmployeeRole
 *     tags: [EmployeeRole]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the EmployeeRole to delete
 *     responses:
 *       200:
 *         description: The EmployeeRole was successfully deleted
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
 *                   example: EmployeeRole deleted successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *       500:
 *         description: Some server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: failed
 *                 message:
 *                   type: string
 *                   example: Internal server error
 *                 statusCode:
 *                   type: integer
 *                   example: 500
 */
router.delete('/:id', 
  sessionModule.middleware.authenticate(),
  EmployeeRoleController.deleteEmployeeRole
);


export default router;
