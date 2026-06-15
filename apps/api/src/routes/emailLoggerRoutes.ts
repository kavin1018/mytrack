import * as express from 'express';

import sessionModule from '@modules/session';
import EmailLoggerController from '@root/controllers/emailLogger';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     EmailLogger:
 *       type: object
 *       properties:
 *         EmailLoggerId:
 *           type: integer
 *           description: The unique identifier for the email logger entry
 *         FromEmail:
 *           type: string
 *           description: The sender's email address
 *         ToEmail:
 *           type: string
 *           description: The recipient's email address
 *         EmailType:
 *           type: string
 *           description: The type of the email (e.g., Notification, Alert)
 *         Subject:
 *           type: string
 *           description: The subject of the email
 *         Message:
 *           type: string
 *           description: The content of the email
 *         EmailStatus:
 *           type: string
 *           description: The status of the email (e.g., Sent, Failed, Pending)
 *         SentAt:
 *           type: string
 *           format: date-time
 *           description: The date and time when the email was sent
 *       example:
 *         EmailLoggerId: 1
 *         FromEmail: "test@gmail.com"
 *         ToEmail: "test@gmail.com"
 *         EmailType: "test"
 *         Subject: "Test Email"
 *         Message: "This is a test message."
 *         EmailStatus: "Sent"
 *         SentAt: "2024-09-28T12:00:00Z"
 */

/**
 * @swagger
 * tags:
 *   name: EmailNotification
 *   description: API for managing email logs
 */

/**
 * @swagger
 * /api/email-notification:
 *   get:
 *     summary: Retrieve a list of email logs
 *     tags: [EmailNotification]
 *     responses:
 *       200:
 *         description: A list of email logs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   description: Status of the response
 *                 message:
 *                   type: string
 *                   description: Message describing the result of the request
 *                 statusCode:
 *                   type: integer
 *                   description: HTTP status code of the response
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       EmailLoggerId:
 *                         type: integer
 *                         description: The unique identifier for the email logger entry
 *                       FromEmail:
 *                         type: string
 *                         description: The sender's email address
 *                       ToEmail:
 *                         type: string
 *                         description: The recipient's email address
 *                       EmailType:
 *                         type: string
 *                         description: The type of the email
 *                       Subject:
 *                         type: string
 *                         description: The subject of the email
 *                       Message:
 *                         type: string
 *                         description: The content of the email
 *                       EmailStatus:
 *                         type: string
 *                         description: The status of the email (e.g., Sent, Failed)
 *                       SentAt:
 *                         type: object
 *                         description: The timestamp when the email was sent
 *                         properties:
 *                           // Add additional properties here based on your SentAt structure
 *                 example:
 *                   status: "success"
 *                   message: "EmailLogger retrieved successfully"
 *                   statusCode: 200
 *                   data:
 *                     EmailLoggerId: 1
 *                     FromEmail: "test@gmail.com"
 *                     ToEmail: "test@gmail.com"
 *                     EmailType: "test"
 *                     Subject: "test"
 *                     Message: "test"
 *                     EmailStatus: "test"
 *                     SentAt:   // Add structure details if available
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
    EmailLoggerController.getEmailLogger
  );


/**
 * @swagger
 * /api/email-notification/{id}:
 *   put:
 *     summary: Retrieve a list of email logs
 *     tags: [EmailNotification]
 *     responses:
 *       200:
 *         description: A list of email logs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   description: Status of the response
 *                 message:
 *                   type: string
 *                   description: Message describing the result of the request
 *                 statusCode:
 *                   type: integer
 *                   description: HTTP status code of the response
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       EmailLoggerId:
 *                         type: integer
 *                         description: The unique identifier for the email logger entry
 *                       FromEmail:
 *                         type: string
 *                         description: The sender's email address
 *                       ToEmail:
 *                         type: string
 *                         description: The recipient's email address
 *                       EmailType:
 *                         type: string
 *                         description: The type of the email
 *                       Subject:
 *                         type: string
 *                         description: The subject of the email
 *                       Message:
 *                         type: string
 *                         description: The content of the email
 *                       EmailStatus:
 *                         type: string
 *                         description: The status of the email (e.g., Sent, Failed)
 *                       SentAt:
 *                         type: object
 *                         description: The timestamp when the email was sent
 *                         properties:
 *                           // Add additional properties here based on your SentAt structure
 *                 example:
 *                   status: "success"
 *                   message: "EmailLogger retrieved successfully"
 *                   statusCode: 200
 *                   data:
 *                     EmailLoggerId: 1
 *                     FromEmail: "test@gmail.com"
 *                     ToEmail: "test@gmail.com"
 *                     EmailType: "test"
 *                     Subject: "test"
 *                     Message: "test"
 *                     EmailStatus: "test"
 *                     SentAt:   // Add structure details if available
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */

router.put(
    '/:id',
    sessionModule.middleware.authenticate(),
    EmailLoggerController.updateEmailLogger
  );



export default router;
