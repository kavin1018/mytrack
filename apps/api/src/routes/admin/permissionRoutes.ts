import * as express from 'express';
import sessionModule from '@modules/session';
import PermissionController from '@root/controllers/admin/permission';
import { Request, Response, NextFunction } from 'express';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     Permission:
 *       type: object
 *       required:
 *         - Name
 *       properties:
 *         PermissionId:
 *           type: integer
 *           description: The auto-generated ID of the COBE entry
 *         EmployeeId:
 *           type: integer
 *           description: The ID representing the declaration type
 *         ViewerEmployeeId:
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
 *         PermissionId: 1
 *         EmployeeId: 12345
 *         ViewerEmployeeId: 12345
 *         Status: Active
 *         CreatedBy: 282424
 *         ModifiedBy: 282424
 *         CreatedDate: "2024-10-28T19:20:57Z"
 *         ModifiedDate: "2024-10-28T19:20:57Z"
 */

/**
 * @swagger
 * tags:
 *   - name: Permission
 *     description: API for managing Permission entries
 */

/**
 * @swagger
 * /api/admin/permission:
 *   get:
 *     summary: Retrieve all Permission entries
 *     tags: [Permission]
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
 *         description: A list of Permission entries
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
 *                   example: Permission retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 totalCount:
 *                   type: integer
 *                   example: 1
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
 *                       example: null
 *                     sortBy:
 *                       type: string
 *                       example: PermissionId
 *                     orderBy:
 *                       type: string
 *                       example: desc
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       PermissionId:
 *                         type: integer
 *                         example: 1
 *                       EmployeeId:
 *                         type: integer
 *                         example: 282424
 *                       ViewerEmployeeId:
 *                         type: integer
 *                         example: 282411
 *                       Status:
 *                         type: string
 *                         example: Active
 *                       CreatedBy:
 *                         type: string
 *                         example: "Rooyahaiti Binti Yakub"
 *                       ModifiedBy:
 *                         type: string
 *                         example: "N/A"
 *                       CreatedDate:
 *                         type: string
 *                         format: date
 *                         example: "20/11/2024"
 *                       ModifiedDate:
 *                         type: string
 *                         format: date
 *                         example: "20/11/2024"
 */
router.get(
  '/',
  sessionModule.middleware.authenticate(),
  PermissionController.getAllPermission
);


export default router;
