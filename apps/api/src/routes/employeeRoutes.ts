import * as express from 'express';
import sessionModule from '@modules/session';
import EmployeeController from '@root/controllers/employees';

const router = express.Router({ mergeParams: true });


/**
 * @swagger
 * components:
 *   schemas:
 *     Employee:
 *       type: object
 *       required:
 *         - EmployeeName
 *       properties:
 *         EmployeeId:
 *           type: string
 *           description: The auto-generated id of the employee
 *         EmployeeNo:
 *           type: string
 *           description: Employee no  of the employee
 *         Name:
 *           type: string
 *           description: Employee Name of the Employee
 *         Status:
 *           type: string 
 *           description: Status of the Employee
 *         CreatedBy:
 *           type: string
 *           description: Create by the Employee
 *         ModifiedBy:
 *           type: string
 *           description: Modified by the Employee
 *         CreatedDate:
 *           type: string
 *           description: Created Date of the Employee
 *         ModifiedDate:
 *           type: string
 *           description: Modified Date of the Employee
 *       example:
 *         EmployeeId: 3
 *         EmployeeNo: 3
 *         Name: Guru
 *         Status: Active
 *         CreatedBy: 1
 *         ModifiedBy: 1
 *         CreatedDate: 2021-05-21 05:01:01
 *         ModifiedDate: 2021-05-21 05:01:01
 */

/**
 * @swagger
 * tags:
 *   name: Employee
 *   description: The Employees managing API
 */

/**
 * @swagger
 * /api/employees:
 *   get:
 *     summary: Returns the list of all the employees
 *     tags: [Employee]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: number
 *         description: The number of items to skip before starting to collect the result set.
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: number
 *         description: The numbers of items to return.
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: The search by employee name
 *       - in: query
 *         name: departmentCode
 *         schema:
 *           type: string
 *         description: The search by Department Code
 *     responses:
 *       200:
 *         description: The list of the employees
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Employee'
 */
router.get(
    '/',
    sessionModule.middleware.authenticate(),
    EmployeeController.getAllEmployees
  );

  /**
 * @swagger
 * /api/employees/division:
 *   get:
 *     summary: Returns the list of all the employees
 *     tags: [Employee]
 *     responses:
 *       200:
 *         description: The list of the employees
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Employee'
 */
router.get(
  '/division',
  sessionModule.middleware.authenticate(),
  EmployeeController.getEmployeesDivision
);

 /**
 * @swagger
 * /api/employees/department:
 *   get:
 *     summary: Returns the list of all the employees
 *     tags: [Employee]
 *     responses:
 *       200:
 *         description: The list of the employees
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Employee'
 */
router.get(
  '/department',
  sessionModule.middleware.authenticate(),
  EmployeeController.getEmployeesDepartment
);

 /**
 * @swagger
 * /api/employees/exclude:
 *   get:
 *     summary: Returns the list of excluded employees (Permanent and Direct Hired only)
 *     tags: [Employee]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: number
 *         description: The page number for pagination
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: number
 *         description: The number of items per page
 *       - in: query
 *         name: keyword
 *         schema:
 *           type: string
 *         description: Search by employee name or employee ID
 *       - in: query
 *         name: costCentreCode
 *         schema:
 *           type: string
 *         description: Filter by cost centre code
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [Name, EmployeeId, EmployeeNo, Department, Designation, eType]
 *         description: Column to sort by
 *       - in: query
 *         name: orderBy
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *         description: Sort order
 *     responses:
 *       200:
 *         description: The list of excluded employees
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Employee'
 */
router.get(
  '/exclude',
  sessionModule.middleware.authenticate(),
  EmployeeController.getExcludedEmployees
);

 /**
 * @swagger
 * /api/employees/{id}:
 *   get:
 *     summary: Returns the list of all the employees
 *     tags: [Employee]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: number
 *         description: The number of items to skip before starting to collect the result set.
 *     responses:
 *       200:
 *         description: The list of the employees
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Employee'
 */
router.get(
  '/:id',
  sessionModule.middleware.authenticate(),
  EmployeeController.getEmployeeById
);


  
export default router;