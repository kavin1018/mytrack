import * as express from 'express';

import sessionModule from '@modules/session';
import EmailController from '@controllers/emailController';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     Email:
 *       type: object
 *       properties:
 *         EmailTemplateId:
 *           type: integer
 *           description: The unique identifier for the email template
 *         TemplateName:
 *           type: string
 *           description: The name of the email template
 *         Subject:
 *           type: string
 *           description: The subject of the email
 *         BodyTemplate:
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
 *         EmailTemplateId: 1
 *         TemplateName: "welcome_email"
 *         Subject: "Welcome, {{name}}"
 *         BodyTemplate: "Hello {{name}}, welcome to our service!"
 *         Status: "active"
 *         CreatedBy: "admin"
 *         ModifiedBy: "admin"
 *         CreatedDate: "2024-01-01T10:00:00Z"
 *         ModifiedDate: "2024-01-02T12:00:00Z"
 */

/**
 * @swagger
 * tags:
 *   name: Email
 *   description: API for managing email templates
 */

/**
 * @swagger
 * /api/test-email:
 *   post:
 *     summary: Retrieve a list of email templates
 *     tags: [Email]
 *     responses:
 *       200:
 *         description: A list of email templates
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/EmailTemplate'
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.post(
    '/',
    // sessionModule.middleware.authenticate(),
    EmailController.testEmail
  );


  export default router;