import * as express from 'express';
import MasterController from '@root/controllers/masterController';
import sessionModule from '@modules/session';
const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * components:
 *   schemas:
 *     Master:
 *       type: object
 *       properties:
 *         Grade:
 *           type: object
 *           description: Grade Details
 *         Group:
 *           type: object
 *           description: Group Details
 *       example:
 *         Grade: {}
 *         Group: {}
 */   

/**
 * @swagger
 * tags:
 *   name: Master
 *   description: The masters list API
 */

/**
 * @swagger
 * /api/masters:
 *   get:
 *     summary: Returns the list of all the masters
 *     tags: [Master]
 *     responses:
 *       200:
 *         description: The list of the masters
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Master'
 */

router.get('/',
    sessionModule.middleware.authenticate(),
    MasterController.getAllMasters
);

export default router;