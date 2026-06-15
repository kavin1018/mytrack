import * as express from 'express';
import sessionModule from '@modules/session';
import SapTemplateController from '@root/controllers/admin/sapTemplate';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     DeductionSAPTemplate:
 *       type: object
 *       properties:
 *         DeductionTemplateId:
 *           type: integer
 *         TemplateName:
 *           type: string
 *         FileInfoId:
 *           type: integer
 *         TemplateStatus:
 *           type: string
 *         Status:
 *           type: integer
 *         IsFinalData:
 *           type: integer
 *         CreatedBy:
 *           type: integer
 *         ModifiedBy:
 *           type: integer
 *         CreatedDate:
 *           type: string
 *           description: Formatted date (DD/MM/YYYY @ h:mm AM/PM)
 *         ModifiedDate:
 *           type: string
 *           description: Formatted date (DD/MM/YYYY @ h:mm AM/PM)
 */

/**
 * @swagger
 * tags:
 *   name: DeductionSAPTemplate
 *   description: API for SAP Deduction Templates
 */

/**
 * @swagger
 * /api/admin/deduction-sap-template:
 *   get:
 *     summary: Retrieve Deduction SAP Templates
 *     tags: [DeductionSAPTemplate]
 *     responses:
 *       200:
 *         description: A list of Deduction SAP Templates
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get(
  '/deduction-sap-template',
  sessionModule.middleware.authenticate(),
  SapTemplateController.getAllDeductionSAPTemplate
);

/**
 * @swagger
 * /api/admin/deduction-sap-template/update-finaldata/{id}:
 *   put:
 *     summary: Mark Deduction SAP Template as Final Data
 *     tags: [DeductionSAPTemplate]
 */
router.put(
  '/deduction-sap-template/update-finaldata/:id',
  sessionModule.middleware.authenticate(),
  SapTemplateController.updateDeductionIsFinalData
);

/**
 * @swagger
 * /api/admin/sap-template/deduction:
 *   post:
 *     summary: Generate Deduction export for date range and upload
 *     tags: [DeductionSAPTemplate]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               startDate:
 *                 type: string
 *                 example: "2025-09-01"
 *               endDate:
 *                 type: string
 *                 example: "2025-09-10"
 *     responses:
 *       200:
 *         description: Export generated and uploaded
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.post(
  '/sap-template/deduction',
  sessionModule.middleware.authenticate(),
  SapTemplateController.exportDeductionSAPTemplate
);

/**
 * @swagger
 * /api/admin/payback-sap-template:
 *   get:
 *     summary: Retrieve Payback SAP Templates
 *     tags: [PaybackSAPTemplate]
 */
router.get(
  '/payback-sap-template',
  sessionModule.middleware.authenticate(),
  SapTemplateController.getAllPaybackSAPTemplate
);

/**
 * @swagger
 * /api/admin/payback-sap-template/update-finaldata/{id}:
 *   put:
 *     summary: Mark Payback SAP Template as Final Data
 *     tags: [PaybackSAPTemplate]
 */
router.put(
  '/payback-sap-template/update-finaldata/:id',
  sessionModule.middleware.authenticate(),
  SapTemplateController.updatePaybackIsFinalData
);

/**
 * @swagger
 * /api/admin/sap-template/payback:
 *   post:
 *     summary: Generate Payback export for date range and upload
 *     tags: [PaybackSAPTemplate]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               startDate:
 *                 type: string
 *                 example: "2025-09-01"
 *               endDate:
 *                 type: string
 *                 example: "2025-09-10"
 *     responses:
 *       200:
 *         description: Export generated and uploaded
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.post(
  '/sap-template/payback',
  sessionModule.middleware.authenticate(),
  SapTemplateController.exportPaybackSAPTemplate
);

/**
 * @swagger
 * /api/admin/sap-template/deduction/delete/{id}:
 *   delete:
 *     summary: Delete Deduction SAP Template
 *     tags: [DeductionSAPTemplate]
 */
router.delete(
  '/sap-template/deduction/delete/:id',
  sessionModule.middleware.authenticate(),
  SapTemplateController.deleteDeductionSAPTemplateById
);

/**
 * @swagger
 * /api/admin/sap-template/payback/delete/{id}:
 *   delete:
 *     summary: Delete Payback SAP Template
 *     tags: [PaybackSAPTemplate]
 */
router.delete(
  '/sap-template/payback/delete/:id',
  sessionModule.middleware.authenticate(),
  SapTemplateController.deletePaybackSAPTemplateById
);
export default router;