import * as express from 'express';
import UpdatedeductionController from '@root/controllers/admin/updatededuction';
import sessionModule from '@modules/session';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     Updatededuction:
 *       type: object
 *       properties:
 *         UpdatedeductionId:
 *           type: integer
 *           description: The unique identifier for the email template
 *         TemplateName:
 *           type: string
 *           description: The name of the email template
 *         Subject:
 *           type: string
 *           description: The subject of the email
 *         BodyContent:
 *           type: string
 *           description: The body template of the email, with placeholders for dynamic content
 *         Status:
 *           type: string
 *           description: The status of the template (e.g., active, inactive)
 *         CreatedBy:
 *           type: string
 *           description: The ID of the user who created the template
 *         ModifiedBy:
 *           type: string
 *           description: The ID of the user who last modified the template
 *         CreatedDate:
 *           type: string
 *           format: date-time
 *           description: The date and time when the template was created
 *         ModifiedDate:
 *           type: string
 *           format: date-time
 *           description: The date and time when the template was last modified
 *       example:
 *         UpdatedeductionId: 1
 *         TemplateName: "welcome_email"
 *         Subject: "Welcome, {{name}}"
 *         BodyContent: "Hello {{name}}, welcome to our service!"
 *         Status: "active"
 *         CreatedBy: "admin"
 *         ModifiedBy: "admin"
 *         CreatedDate: "2024-01-01T10:00:00Z"
 *         ModifiedDate: "2024-01-02T12:00:00Z"
 */

/**
 * @swagger
 * tags:
 *   name: Updatededuction
 *   description: API for managing email templates
 */

/**
 * @swagger
 * /api/admin/updatededuction:
 *   get:
 *     summary: Retrieve a list of email templates
 *     tags: [Updatededuction]
 *     responses:
 *       200:
 *         description: A list of email templates
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/updatededuction'
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get(
  '/',
  sessionModule.middleware.authenticate(),
  UpdatedeductionController.getUpdatededuction
);


/**
 * @swagger
 * /api/admin/updatededuction/{id}:
 *   get:
 *     summary: Retrieve an email template by ID
 *     tags: [Updatededuction]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: The ID of the email template to retrieve
 *     responses:
 *       200:
 *         description: A single email template
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/updatededuction'
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Template not found
 *       500:
 *         description: Internal server error
 */
router.get(
  '/:id',
  sessionModule.middleware.authenticate(),
  UpdatedeductionController.getUpdatedeductionById
);


/**
 * @swagger
 * /api/admin/updatededuction/{id}:
 *   put:
 *     summary: Update an existing email template
 *     tags: [Updatededuction]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: The ID of the email template to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               TemplateName:
 *                 type: string
 *                 example: test2
 *               Subject:
 *                 type: string
 *                 example: test
 *               BodyContent:
 *                 type: string
 *                 example: Hello {{name}}, welcome to our service!
 *               ModifiedBy:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       200:
 *         description: Email template updated successfully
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
 *                   example: Email Template updated successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     UpdatedeductionId:
 *                       type: integer
 *                       example: 3
 *                     TemplateName:
 *                       type: string
 *                       example: test2
 *                     Subject:
 *                       type: string
 *                       example: test
 *                     BodyContent:
 *                       type: string
 *                       example: Hello {{name}}, welcome to our service!
 *                     Status:
 *                       type: string
 *                       example: Active
 *                     CreatedBy:
 *                       type: integer
 *                       example: 0
 *                     ModifiedBy:
 *                       type: integer
 *                       example: 1
 *                     CreatedDate:
 *                       type: string
 *                       format: date-time
 *                       example: null
 *                     ModifiedDate:
 *                       type: string
 *                       format: date-time
 *                       example: 2024-09-03T14:32:54.587Z
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Template not found
 *       500:
 *         description: Internal server error
 */

router.post(
  '/',
  sessionModule.middleware.authenticate(),
  UpdatedeductionController.updateUpdatededuction
);


export default router;
