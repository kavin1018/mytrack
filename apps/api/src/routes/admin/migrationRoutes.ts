import * as express from 'express';
import sessionModule from '@modules/session';
import MigrationController from '@root/controllers/admin/migration';

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * tags:
 *   name: Migration
 *   description: Migration management API
 */

/**
 * @swagger
 * /api/admin/migration:
 *   get:
 *     summary: Get Change Approver Current Data
 *     tags: [Migration]
 *     responses:
 *       200:
 *         description: Approver Current data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 message:
 *                   type: string
 *                   example: "Change Approver Current data retrieved successfully"
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     ApproverEmployeeId:
 *                       type: integer
 *                       example: 854745
 *       404:
 *         description: No Change Approver data found
 *       500:
 *         description: Internal server error
 */

router.get('/',
    sessionModule.middleware.authenticate(),
    MigrationController.getAllMigration
);

/**
 * @swagger
 * /api/admin/migration/generated-daily-data:
 *   get:
 *     summary: Get Migration Data
 *     tags: [Migration]
 *     responses:
 *       200:
 *         description: Migration data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 message:
 *                   type: string
 *                   example: "Migration data retrieved successfully"
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     ApproverEmployeeId:
 *                       type: integer
 *                       example: 854745
 *       404:
 *         description: No Change Approver data found
 *       500:
 *         description: Internal server error
 */

router.get('/generated-daily-data',
    sessionModule.middleware.authenticate(),
    MigrationController.getAllGeneratedDailyData
);

/**
 * @swagger
 * /api/admin/migration/generated-utio-data:
 *   get:
 *     summary: Get Migration Data
 *     tags: [Migration]
 *     responses:
 *       200:
 *         description: Migration data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 message:
 *                   type: string
 *                   example: "Migration data retrieved successfully"
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     ApproverEmployeeId:
 *                       type: integer
 *                       example: 854745
 *       404:
 *         description: No Change Approver data found
 *       500:
 *         description: Internal server error
 */

router.get('/generated-utio-data',
    sessionModule.middleware.authenticate(),
    MigrationController.getAllGeneratedUTIOData
);


/**
 * @swagger
 * /api/admin/migration/create-generated-daily-data:
 *   post:
 *     summary: Get Change Approver Current Data
 *     tags: [Migration]
 *     responses:
 *       200:
 *         description: Migration data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 message:
 *                   type: string
 *                   example: "Migrations data retrieved successfully"
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     ApproverEmployeeId:
 *                       type: integer
 *                       example: 854745
 *       404:
 *         description: No Migration data found
 *       500:
 *         description: Internal server error
 */


router.post('/create-generated-daily-data',
    sessionModule.middleware.authenticate(),
    MigrationController.createAllGeneratedDailyData
);


/**
 * @swagger
 * /api/admin/migration/create-generated-utio-data:
 *   post:
 *     summary: Get Change Approver Current Data
 *     tags: [Migration]
 *     responses:
 *       200:
 *         description: Migration data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 message:
 *                   type: string
 *                   example: "Migrations data retrieved successfully"
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     ApproverEmployeeId:
 *                       type: integer
 *                       example: 854745
 *       404:
 *         description: No Migration data found
 *       500:
 *         description: Internal server error
 */

router.post('/create-generated-utio-data',
    sessionModule.middleware.authenticate(),
    // MigrationController.createAllGeneratedUTIOData
);

/**
 * @swagger
 * /api/admin/migration/daily-data-migration:
 *   post:
 *     summary: Trigger daily data migration for a custom date range (cron-equivalent)
 *     description: |
 *       Runs the same full migration logic as the scheduled cron job (migrationJob.ts)
 *       but for a caller-supplied date range instead of yesterday.
 *       Includes UTIO enrichment, leave/travel sync, break-contract detection,
 *       and upserts the complete field set into DailyTrack.
 *     tags: [Migration]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - startDate
 *               - endDate
 *             properties:
 *               startDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-04-01"
 *                 description: Start date in YYYY-MM-DD format
 *               endDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-04-27"
 *                 description: End date in YYYY-MM-DD format (must be >= startDate)
 *     responses:
 *       200:
 *         description: Migration completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 message:
 *                   type: string
 *                   example: "Daily data migration completed successfully for 2026-04-01 to 2026-04-27"
 *       400:
 *         description: Bad request - missing or invalid date fields
 *       401:
 *         description: Unauthorized - authentication required
 *       500:
 *         description: Internal server error
 */
router.post(
    '/daily-data-migration',
    sessionModule.middleware.authenticate(),
    MigrationController.runCronMigrationByDateRange
);

export default router;