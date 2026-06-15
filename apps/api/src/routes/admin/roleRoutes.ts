import * as express from 'express';
import sessionModule from '@modules/session';
import RoleController from '@root/controllers/admin/role';
import { Request, Response, NextFunction } from 'express';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     Role:
 *       type: object
 *       required:
 *         - Name
 *       properties:
 *         RoleId:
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
 *         RoleFormatId:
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
 *         RoleId: 1
 *         Name: Test
 *         DepartmentName: Test
 *         Description: Test
 *         Status: Active
 *         CreatedBy: 282424
 *         ModifiedBy: 282424
 *         CreatedDate: "2024-10-28T19:20:57Z"
 *         ModifiedDate: "2024-10-28T19:20:57Z"
 */

/**
 * @swagger
 * tags:
 *   - name: Role
 *     description: API for managing Role entries
 */

/**
 * @swagger
 * /api/admin/role:
 *   get:
 *     summary: Retrieve all Role entries
 *     tags: [Role]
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
 *                   example: Role retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 201
 *                 data:
 *                   $ref: '#/components/schemas/role'
 */
router.get(
  '/',
  sessionModule.middleware.authenticate(),
  RoleController.getAllRole
);


/**
 * @swagger
 * /api/admin/role/{id}:
 *   get:
 *     summary: Retrieve a Role entry by ID
 *     tags: [Role]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID of the Role entry to retrieve
 *     responses:
 *       200:
 *         description: The Role entry retrieved successfully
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
 *                   example: Role retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 201
 *                 data:
 *                   type: object
 *                   properties:
 *                     RoleId:
 *                       type: integer
 *                       example: 2
 *                     Name:
 *                       type: string
 *                       example: Test
 *                     DepartmentName:
 *                       type: string
 *                       example: Test
 *                     Description:
 *                       type: string
 *                       example: Test
 *                     Status:
 *                       type: integer
 *                       example: 1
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
 *         description: Role entry not found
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
 *                   example: Role not found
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
  RoleController.getRoleById
);

/**
 * @swagger
 * /api/admin/role:
 *   post:
 *     summary: Create a new Role entry
 *     tags: [Role]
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
 *               DepartmentName:
 *                 type: string
 *                 description: The type of employment (e.g., Test)
 *                 example: Test
 *               Description:
 *                 type: string
 *                 description: The type of employment (e.g., Test)
 *                 example: Test
 *               EmployeeIds:
 *                 type: array
 *                 description: The type of employment (e.g., 12345,121552)
 *                 example: Test
 *               PermissionIds:
 *                 type: array
 *                 description: The Permission ids of the role
 *     responses:
 *       201:
 *         description: The Role entry was successfully created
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
 *                   example: Role Created Successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 201
 *                 data:
 *                   type: object
 *                   properties:
 *                     RoleId:
 *                       type: integer
 *                       example: 2
 *                     Name:
 *                       type: string
 *                       example: Test
 *                     DepartmentName:
 *                       type: string
 *                       example: Test
 *                     Description:
 *                       type: string
 *                       example: Test
 *                     EmployeeIds:
 *                       type: string
 *                       example: [123452,124542]
 *                     Status:
 *                       type: integer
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
  RoleController.createRole
);


/**
 * @swagger
 * /api/admin/role/{id}:
 *   put:
 *     summary: Update an existing Role entry
 *     tags: [Role]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the Role entry to update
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
 *               DepartmentName:
 *                 type: string
 *                 description: The type of employment (e.g., Test)
 *                 example: Test
 *               Description:
 *                 type: string
 *                 description: The type of employment (e.g., Test)
 *                 example: Test
 *               EmployeeIds:
 *                 type: array
 *                 description: The type of employment (e.g., 12345)
 *               PermissionIds:
 *                 type: array
 *                 description: The Permission ids of the role
 *     responses:
 *       200:
 *         description: The Role entry was successfully updated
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
 *                   example: Role updated successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     RoleId:
 *                       type: integer
 *                       example: 2
 *                     Name:
 *                       type: string
 *                       example: Test
 *                     DepartmentName:
 *                       type: string
 *                       example: Test
 *                     Description:
 *                       type: string
 *                       example: Test
 *                     EmployeeIds:
 *                       type: string
 *                       example: [1234512,125452]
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
  RoleController.updateRole
);

/**
 * @swagger
 * /api/admin/role/status/{id}:
 *   put:
 *     summary: Update the status of Role by the id
 *     tags: [Role]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The role id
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
 *         description: The role was updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Role'
 *       404:
 *         description: The pp was not found
 *       500:
 *         description: Some error happened
 */
router.put('/status/:id', 
    sessionModule.middleware.authenticate(),
    RoleController.updateRoleStatus
);


/**
 * @swagger
 * /api/admin/role/{id}:
 *   delete:
 *     summary: Delete an existing Role
 *     tags: [Role]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the Role to delete
 *     responses:
 *       200:
 *         description: The Role was successfully deleted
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
 *                   example: Role deleted successfully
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
  RoleController.deleteRole
);

/**
 * @swagger
 * /api/admin/role/{id}:
 *   post:
 *     summary: Update the status of an existing Role
 *     tags: [Role]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The Id of the Role to update
 *       - in: query
 *         name: Status
 *         required: true
 *         description: update status of the Role (1 for Active, 2 for Inactive)
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: The Role was successfully updated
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
 *                   example: Role Active Or InActive successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *       400:
 *         description: Bad request due to missing or invalid parameters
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
 *                   example: Required ID is missing or invalid
 *                 statusCode:
 *                   type: integer
 *                   example: 400
 *       404:
 *         description: Role not found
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
 *                   example: Role not found
 *                 statusCode:
 *                   type: integer
 *                   example: 404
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
router.post('/:id', 
  sessionModule.middleware.authenticate(),
  RoleController.updateRoleStatus
);


export default router;
