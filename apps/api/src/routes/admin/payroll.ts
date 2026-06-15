import * as express from 'express';
import PayrollController from '@root/controllers/admin/payroll';
import sessionModule from '@modules/session';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     Payroll:
 *       type: object
 *       properties:
 *         PayrollId:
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
 *         PayrollId: 1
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
 *   name: Payroll
 *   description: API for managing email templates
 */

/**
 * @swagger
 * /api/admin/payroll:
 *   get:
 *     summary: Retrieve a list of email templates
 *     tags: [Payroll]
 *     responses:
 *       200:
 *         description: A list of email templates
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/payroll'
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
  PayrollController.getPayroll
);

/**
 * @swagger
 * /api/admin/payroll/{id}:
 *   get:
 *     summary: Retrieve an email template by ID
 *     tags: [Payroll]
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
 *               $ref: '#/components/schemas/payroll'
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
  PayrollController.getPayrollById
);

/**
 * @swagger
 * /api/admin/payroll:
 *   post:
 *     summary: Create a new email template
 *     tags: [Payroll]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               TemplateName:
 *                 type: string
 *                 example: test1
 *               Subject:
 *                 type: string
 *                 example: test1
 *               BodyContent:
 *                 type: string
 *                 example: Hello {{name}}, welcome to our service!
 *               CreatedBy:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       201:
 *         description: Email template created successfully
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
 *                   example: Email Template Created successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 201
 *                 data:
 *                   type: object
 *                   properties:
 *                     PayrollId:
 *                       type: integer
 *                       example: 6
 *                     TemplateName:
 *                       type: string
 *                       example: test1
 *                     Subject:
 *                       type: string
 *                       example: test1
 *                     BodyContent:
 *                       type: string
 *                       example: Hello {{name}}, welcome to our service!
 *                     Status:
 *                       type: string
 *                       example: Active
 *                     CreatedBy:
 *                       type: integer
 *                       example: 1
 *                     CreatedDate:
 *                       type: string
 *                       format: date-time
 *                       example: 2024-09-03T14:26:31.490Z
 *                     ModifiedDate:
 *                       type: string
 *                       format: date-time
 *                       example: 2024-09-03T14:26:31.490Z
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.post(
  '/',
  sessionModule.middleware.authenticate(),
  PayrollController.createPayroll
);

/**
 * @swagger
 * /api/admin/payroll/{id}:
 *   put:
 *     summary: Update an existing email template
 *     tags: [Payroll]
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
 *                     PayrollId:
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

router.put(
  '/:id',
  sessionModule.middleware.authenticate(),
  PayrollController.updatePayroll
);

/**
 * @swagger
 * /api/admin/payroll/{id}:
 *   delete:
 *     summary: Delete an email template
 *     tags: [Payroll]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: The ID of the email template to delete
 *     responses:
 *       200:
 *         description: Email template deleted successfully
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
 *                   example: Email Template deleted successfully
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: array
 *                   items: {}
 *                   example: []
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Template not found
 *       500:
 *         description: Internal server error
 */

router.delete(
  '/:id',
  sessionModule.middleware.authenticate(),
  PayrollController.deletePayroll
);

/**
 * @swagger
 * /api/admin/payroll/manual-update:
 *   post:
 *     summary: Manually update payroll records to 'Completed' status
 *     description: Updates all active payroll records where ClosingDate has passed to 'Completed' status. This is the manual version of the automated cron job.
 *     tags: [Payroll]
 *     responses:
 *       200:
 *         description: Payroll records updated successfully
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
 *                   example: Successfully updated 3 payroll record(s) to Completed status
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     updatedCount:
 *                       type: integer
 *                       example: 3
 *                     updatedIds:
 *                       type: array
 *                       items:
 *                         type: integer
 *                       example: [1, 2, 3]
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.post(
  '/manual-update',
  sessionModule.middleware.authenticate(),
  PayrollController.manualUpdatePayrollStatus
);

/**
 * @swagger
 * /api/admin/payroll/{id}:
 *   post:
 *     summary: Update the status of an existing AddressType
 *     tags: [Payroll]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The Id of the AddressType to update
 *       - in: query
 *         name: Status
 *         required: true
 *         description: update status of the AddressType (1 for Active, 2 for Inactive)
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: The AddressType was successfully updated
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
 *                   example: AddressType Active Or InActive successfully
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
 *         description: AddressType not found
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
 *                   example: AddressType not found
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
  PayrollController.updatePayrollStatus
);

export default router;
