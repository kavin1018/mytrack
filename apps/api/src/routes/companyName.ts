import * as express from 'express';
import sessionModule from '@modules/session';
import CompanyNameController from '@root/controllers/companyName';

const router = express.Router({ mergeParams: true });

/**
 * @openapi
 * /companynames:
 *   get:
 *     summary: Get all company names (staff with specific categories)
 *     tags:
 *       - CompanyName
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: companyCode
 *         schema:
 *           type: string
 *         required: false
 *         description: Company code to filter results
 *     responses:
 *       200:
 *         description: Successful fetch of staff data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       Emp_code:
 *                         type: string
 *                       Emp_Name:
 *                         type: string
 *                       EMAIL:
 *                         type: string
 *                       IC_NO:
 *                         type: string
 *                       CARD_NO:
 *                         type: string
 *                       CATE_CODE:
 *                         type: string
 *                       POST_CODE:
 *                         type: string
 *                       COM_CODE:
 *                         type: string
 *                       SHIFT_TEAM:
 *                         type: string
 *                       IS_VALID_STAFF:
 *                         type: integer
 *                 count:
 *                   type: integer
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get(
  '/',
  sessionModule.middleware.authenticate(),
  CompanyNameController.getAllCompanyNames
);

export default router;


