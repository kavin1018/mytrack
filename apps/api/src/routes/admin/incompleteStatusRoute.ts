import * as express from 'express';
import sessionModule from '@modules/session';
import IncompleteStatusController from '@root/controllers/admin/incompleteStatus';
import { Request, Response, NextFunction } from 'express';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     IncompleteStatus:
 *       type: object
 *       required:
 *         - Name
 *       properties:
 *         IncompleteStatusId:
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
 *         LocationFormatId:
 *           type: integer
 *           description: The ID representing the declaration type
 *         Status:
 *           type: integer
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
 *         IncompleteStatusId: 1
 *         Name: Test
 *         Status: 1
 *         CreatedBy: 282424
 *         ModifiedBy: 282424
 *         CreatedDate: "2024-10-28T19:20:57Z"
 *         ModifiedDate: "2024-10-28T19:20:57Z"
 */

/**
 * @swagger
 * tags:
 *   - name: IncompleteStatus
 *     description: API for managing IncompleteStatus entries
 */

/**
 * @swagger
 * /api/admin/incomplete-status:
 *   get:
 *     summary: Retrieve all IncompleteStatus entries
 *     tags: [IncompleteStatus]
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
 *                   example: IncompleteStatus retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 201
 *                 data:
 *                   $ref: '#/components/schemas/incomplete-status'
 */
router.get(
  '/',
  sessionModule.middleware.authenticate(),
  IncompleteStatusController.getAllIncompleteStatus
);


/**
 * @swagger
 * /api/admin/incomplete-status/{id}:
 *   get:
 *     summary: Retrieve a IncompleteStatus entry by ID
 *     tags: [IncompleteStatus]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID of the IncompleteStatus entry to retrieve
 *     responses:
 *       200:
 *         description: The IncompleteStatus entry retrieved successfully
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
 *                   example: IncompleteStatus retrieved successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 201
 *                 data:
 *                   type: object
 *                   properties:
 *                     IncompleteStatusId:
 *                       type: integer
 *                       example: 2
 *                     Name:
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
 *         description: IncompleteStatus entry not found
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
 *                   example: IncompleteStatus not found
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
  IncompleteStatusController.getAllIncompleteStatusById
);

/**
 * @swagger
 * /api/admin/incomplete-status:
 *   post:
 *     summary: Create a new IncompleteStatus entry
 *     tags: [IncompleteStatus]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               Name:
 *                 type: string
 *                 description: The type of employment (e.g., Full-Time, Test)
 *                 example: Test
 *     responses:
 *       201:
 *         description: The IncompleteStatus entry was successfully created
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
 *                   example: IncompleteStatus Created Successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 201
 *                 data:
 *                   type: object
 *                   properties:
 *                     IncompleteStatusId:
 *                       type: integer
 *                       example: 2
 *                     Status:
 *                       type: integer
 *                       example: 1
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
  IncompleteStatusController.createIncompleteStatus
);


/**
 * @swagger
 * /api/admin/incomplete-status/{id}:
 *   put:
 *     summary: Update an existing IncompleteStatus entry
 *     tags: [IncompleteStatus]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the IncompleteStatus entry to update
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
 *                 description: The type of employment (e.g., Full-Time, Test)
 *                 example: Test
 *     responses:
 *       200:
 *         description: The IncompleteStatus entry was successfully updated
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
 *                   example: IncompleteStatus updated successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     IncompleteStatusId:
 *                       type: integer
 *                       example: 2
 *                     Name:
 *                       type: string
 *                       example: Test
 *                     Status:
 *                       type: integer
 *                       example: 1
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
  IncompleteStatusController.updateIncompleteStatus
);


/**
 * @swagger
 * /api/admin/incomplete-status/{id}:
 *   delete:
 *     summary: Delete an existing IncompleteStatus
 *     tags: [IncompleteStatus]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the IncompleteStatus to delete
 *     responses:
 *       200:
 *         description: The IncompleteStatus was successfully deleted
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
 *                   example: IncompleteStatus deleted successfully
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
  IncompleteStatusController.deleteIncompleteStatus
);

/**
 * @swagger
 * /api/admin/incomplete-status/{id}:
 *   post:
 *     summary: Update the status of an existing IncompleteStatus
 *     tags: [IncompleteStatus]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The Id of the IncompleteStatus to update
 *       - in: query
 *         name: Status
 *         required: true
 *         description: update status of the IncompleteStatus (1 for Active, 2 for Inactive)
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: The IncompleteStatus was successfully updated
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
 *                   example: IncompleteStatus Active Or InActive successfully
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
 *         description: IncompleteStatus not found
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
 *                   example: IncompleteStatus not found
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
  IncompleteStatusController.updateLocationStatus
);


export default router;
