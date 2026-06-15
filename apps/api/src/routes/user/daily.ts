import * as express from 'express';
import sessionModule from '@modules/session';
import DailyController from '@root/controllers/user/daily';

const router = express.Router({ mergeParams: true });
import multer from 'multer';

//// Configure multer for initial upload (to a temporary folder)
//const storage = multer.diskStorage({
//  destination: (req, file, cb) => {
//    cb(null, ''); // Specify the upload directory
//  },
//  filename: (req, file, cb) => {
//    cb(null, file.originalname);
//  }
//});


//const upload = multer({ storage });

// Configure multer to use memory storage
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit per file
  }
});

/**
 * @swagger
 * tags:
 *   name: Approver
 *   description: Approver management API
 */

/**
 * @swagger
 * /api/users/daily:
 *   get:
 *     summary: Get Change Approver Current Data
 *     tags: [Approver]
 *     parameters:
 *       - in: query
 *         name: employeeId
 *         type: integer
 *         description: EmployeeId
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
    DailyController.getDailyList
);
/**
 * @swagger
 * /api/users/daily/reason:
 *   get:
 *     summary: Get Change Approver Current Data
 *     tags: [Approver]
 *     parameters:
 *       - in: query
 *         name: employeeId
 *         type: integer
 *         description: EmployeeId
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

router.get('/reason', 
    sessionModule.middleware.authenticate(),
    DailyController.getReasonvalue
);
/**
 * @swagger
 * /api/users/daily:
 *   post:
 *     summary: Get Change Approver Current Data
 *     tags: [Approver]
 *     parameters:
 *       - in: query
 *         name: employeeId
 *         type: integer
 *         description: EmployeeId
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

router.post('/', 
    sessionModule.middleware.authenticate(),
    upload.any(),
    DailyController.updateDailyAttendance
);

export default router;