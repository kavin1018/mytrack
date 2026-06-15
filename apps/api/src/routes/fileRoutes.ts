import * as express from 'express';
import sessionModule from '@modules/session';
import fileInfoController from '@root/controllers/fileInfoController';
 
const router = express.Router({ mergeParams: true });
 
 
/**
 * @swagger
 * components:
 *   schemas:
 *     FileInfo:
 *       type: object
 *       required:
 *         - FileName
 *       properties:
 *         FileInfoId:
 *           type: string
 *           description: The auto-generated id of the file info
 *         FileName:
 *           type: string
 *           description: File Info no  of the file
 *         AttachmentPath:
 *           type: string
 *           description: File Name of the file
 *         Status:
 *           type: string
 *           description: Status of the file
 *         CreatedBy:
 *           type: string
 *           description: Create by the file
 *         ModifiedBy:
 *           type: string
 *           description: Modified by the File
 *         CreatedDate:
 *           type: string
 *           description: Created Date of the file
 *         ModifiedDate:
 *           type: string
 *           description: Modified Date of the file
 *       example:
 *         FileInfoId: 3
 *         FileName: Guru
 *         AttachmentPath: ''
 *         Status: Active
 *         CreatedBy: 1
 *         ModifiedBy: 1
 *         CreatedDate: 2021-05-21 05:01:01
 *         ModifiedDate: 2021-05-21 05:01:01
 */
 
/**
 * @swagger
 * tags:
 *   name: FileInfo
 *   description: The fileinfo managing API
 */
 
 
  /**
 * @swagger
 * /api/file-info/multiple:
 *   get:
 *     summary: Get the approver by file info id
 *     tags: [FileInfo]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The file info id
 *     responses:
 *       200:
 *         description: The Approver of the file info Id
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/FileInfo'
 *       404:
 *         description: The approver type was not found
 */
 
  router.get('/multiple',
    sessionModule.middleware.authenticate(),
    fileInfoController.getMultipleFileInfoByIds
  );
  /**
 * @swagger
 * /api/file-info/{id}:
 *   get:
 *     summary: Get the approver by file info id
 *     tags: [FileInfo]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The file info id
 *     responses:
 *       200:
 *         description: The Approver of the file info Id
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/FileInfo'
 *       404:
 *         description: The approver type was not found
 */
 
  router.get('/:id',
    sessionModule.middleware.authenticate(),
    fileInfoController.getFileInfoById
  );
 
  /**
 * @swagger
 * /api/file-info/{id}:
 *   delete:
 *     summary: Delete file info by id
 *     tags: [FileInfo]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The file info id to delete
 *     responses:
 *       200:
 *         description: FileInfo deleted
 *       404:
 *         description: FileInfo not found
 */
 router.delete('/:id',
    sessionModule.middleware.authenticate(),
    fileInfoController.deleteFileInfoById
  );
 
export default router;
