import { Request, Response, NextFunction } from 'express';
import DeductionSAPTemplate from '@models/DeductionSAPTemplate';
import { successResponse, errorResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from '@utils/statusCodes';
import moment from 'moment';
import PaybackSAPTemplate from '@root/models/PaybackSAPTemplate';
import DailyTrack from '@root/models/dailyTrack';
import FileInfo from '@root/models/FileInfo';
import { azureStorageService } from '@root/utils/azurestorage';
import * as XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';
import { getLoginEmployeeId } from '@root/utils/helper';
import { getEmployeeById } from '@root/utils/getEmployeebyId';

class SapTemplateController {
  public async getAllDeductionSAPTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const templates = await DeductionSAPTemplate.query()
        .modify('notDeleted')
        .select('*')
        .orderBy('DeductionTemplateId', 'desc');
      
      const modifiedByEmployees = await Promise.all(
        templates.map(row => getEmployeeById(Number(row.ModifiedBy)))
      );
      const createdByEmployees = await Promise.all(
        templates.map(row => getEmployeeById(Number(row.CreatedBy)))
      );
            
      const formatted = templates.map((t: any, index: number) => ({
        ...t,
        CreatedDateFormat: SapTemplateController.formatToUTC(t.CreatedDate),
        ModifiedDateFormat: SapTemplateController.formatToUTC(t.ModifiedDate),
        CreatedDate: t.CreatedDate,
        ModifiedDate: t.ModifiedDate,
        CreatedBy: createdByEmployees[index]?.Name || '',
        ModifiedBy: modifiedByEmployees[index]?.Name || '',
      }));

      res.status(StatusCodes.OK).json(
        successResponse(SUCCESS_MESSAGES.DEDUCTION.RETRIEVED, formatted, StatusCodes.OK)
      );
    } catch (error) {
      next(error);
    }
  }

  public async updateDeductionIsFinalData(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { IsFinalData } = req.body;
      const numericId = Number(id);
      
      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(ERROR_MESSAGES.INVALID, ERROR_MESSAGES.INVALID, StatusCodes.INVALID_PARAMS)
        );
        return;
      }

      // Validate IsFinalData from request body
      if (IsFinalData === undefined || IsFinalData === null) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(ERROR_MESSAGES.REQUIRED, "IsFinalData is required", StatusCodes.BAD_REQUEST)
        );
        return;
      }

      // Check if record exists
      const existingRecord = await DeductionSAPTemplate.query()
        .modify('notDeleted')
        .findById(numericId);

      if (!existingRecord) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(ERROR_MESSAGES.NOT_FOUND, ERROR_MESSAGES.NOT_FOUND, StatusCodes.NOT_FOUND)
        );
        return;
      }

      // Update IsFinalData with value from request body
      const updatedRecord = await DeductionSAPTemplate.query()
        .patchAndFetchById(numericId, { IsFinalData: Number(IsFinalData) });

      res.status(StatusCodes.OK).json(
        successResponse(SUCCESS_MESSAGES.DEDUCTION.UPDATED, updatedRecord, StatusCodes.OK)
      );
    } catch (error) {
      next(error);
    }
  }

  public async getAllPaybackSAPTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const templates = await PaybackSAPTemplate.query()
        .modify('notDeleted')
        .select('*')
        .orderBy('PaybackTemplateId', 'desc');

        const modifiedByEmployees = await Promise.all(
          templates.map(row => getEmployeeById(Number(row.ModifiedBy)))
        );
        const createdByEmployees = await Promise.all(
          templates.map(row => getEmployeeById(Number(row.CreatedBy)))
        );

      const formatted = templates.map((t: any , index: number) => ({
        ...t,
        CreatedDateFormat: SapTemplateController.formatToUTC(t.CreatedDate),
        ModifiedDateFormat: SapTemplateController.formatToUTC(t.ModifiedDate),
        CreatedDate: t.CreatedDate,
        ModifiedDate: t.ModifiedDate,
        CreatedBy: createdByEmployees[index]?.Name || '',
        ModifiedBy: modifiedByEmployees[index]?.Name || '',

      }));

      res.status(StatusCodes.OK).json(
        successResponse(SUCCESS_MESSAGES.DEDUCTION.RETRIEVED, formatted, StatusCodes.OK)
      );
    } catch (error) {
      next(error);
    }
  }

  public async updatePaybackIsFinalData(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { IsFinalData } = req.body;
      const numericId = Number(id);
      
      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(ERROR_MESSAGES.INVALID, ERROR_MESSAGES.INVALID, StatusCodes.INVALID_PARAMS)
        );
        return;
      }

      // Validate IsFinalData from request body
      if (IsFinalData === undefined || IsFinalData === null) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(ERROR_MESSAGES.REQUIRED, "IsFinalData is required", StatusCodes.BAD_REQUEST)
        );
        return;
      }

      // Check if record exists
      const existingRecord = await PaybackSAPTemplate.query()
        .modify('notDeleted')
        .findById(numericId);

      if (!existingRecord) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(ERROR_MESSAGES.NOT_FOUND, ERROR_MESSAGES.NOT_FOUND, StatusCodes.NOT_FOUND)
        );
        return;
      }

      // Update IsFinalData with value from request body
      const updatedRecord = await PaybackSAPTemplate.query()
        .patchAndFetchById(numericId, { IsFinalData: Number(IsFinalData) });

      res.status(StatusCodes.OK).json(
        successResponse(SUCCESS_MESSAGES.DEDUCTION.UPDATED, updatedRecord, StatusCodes.OK)
      );
    } catch (error) {
      next(error);
    }
  }

  public async exportDeductionSAPTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate,deductedPayrollPeriodId } = req.body as { startDate?: string; endDate?: string; deductedPayrollPeriodId?:number; };

      if (!startDate || !endDate) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(ERROR_MESSAGES.REQUIRED, "startDate and endDate are required", StatusCodes.BAD_REQUEST)
        );
        return;
      }

      if (!deductedPayrollPeriodId ) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(ERROR_MESSAGES.REQUIRED, "Deducted Payroll Period", StatusCodes.BAD_REQUEST)
        );
        return;
      }

      const start = moment(startDate, 'YYYY-MM-DD', true);
      const end = moment(endDate, 'YYYY-MM-DD', true);

      // if (!start.isValid() || !end.isValid() || end.isBefore(start)) {
      //   res.status(StatusCodes.BAD_REQUEST).json(
      //     errorResponse(ERROR_MESSAGES.INVALID, "Invalid date range", StatusCodes.BAD_REQUEST)
      //   );
      //   return;
      // }

      // Check if template with same parameters already exists
      const rangeStr = start.isSame(end) ? start.format('YYYY-MM-DD') : `${start.format('YYYY-MM-DD')}_to_${end.format('YYYY-MM-DD')}`;
      const fileName = `Deduction_${rangeStr}.csv`;
      // Look for existing template with same parameters
      const existingTemplate = await (DeductionSAPTemplate.query() as any)
        .where('TemplateName', fileName)
        .where('DeductedPayrollPeriodId', Number(deductedPayrollPeriodId))
        .first();
      const records = await DailyTrack.query()
        .select(
          'EmployeeId',
          'Name',
          'TAStatus',
          'IsCompleted',
          'Date',
          'DeductionStatus',
          'DeductionDate',
        )
        .modify('active')
        .where('DeductionStatus', 'Deducted')
        .where('DeductedPayrollPeriodId',Number(deductedPayrollPeriodId))
        // .whereBetween('Date', [start.format('YYYY-MM-DD'), end.format('YYYY-MM-DD')]);

      const rows = records.map((r: any) => ({
        NewNumber: r.EmployeeId,
        // EmployeeName: r.Name,
        // TAStatus: r.TAStatus,
        Code: 1,
        Start: moment(r.Date).format('YYYYMMDD'),
        End: moment(r.Date).format('YYYYMMDD'),
        Codes: "0123",
        // RecordType: r.DeductionStatus,
      }));

      if (!rows.length) {
        res.status(StatusCodes.OK).json(
          successResponse(SUCCESS_MESSAGES.DEDUCTION.RETRIEVED, { message: 'No data found for given range', count: 0 }, StatusCodes.OK)
        );
        return;
      }

      // Generate CSV content from the data
      const ws = XLSX.utils.json_to_sheet(rows, {
        header: ['NewNumber', 'Code', 'Start', 'End', 'Codes'],
      });
      const csvContent = XLSX.utils.sheet_to_csv(ws);

      // Add UTF-8 BOM for Excel compatibility
      const BOM = '\uFEFF';
      const csvWithBOM = BOM + csvContent;

      const tempDir = path.join(process.cwd(), 'uploads', 'tmp');
      await fs.promises.mkdir(tempDir, { recursive: true });
      const filePath = path.join(tempDir, fileName);
      await fs.promises.writeFile(filePath, csvWithBOM, 'utf-8');

      const blobName = `mytravel/deductions/${fileName}`;
      const { url } = await azureStorageService.uploadLocalFile(
        filePath,
        blobName,
        'text/csv'
      );

      try {
        await fs.promises.unlink(filePath);
      } catch (error) {
        console.error('Error deleting temp file:', error);
      }
      let result;
      // const employeeId = Number(getLoginEmployeeId(res));
      // const now = new Date();
      if (existingTemplate) {
        try {
          if (!existingTemplate.FileInfoId) {
            throw new Error('FileInfoId is missing in existing template');
          }
          // Update existing file info
          const fileInfoUpdate = await (FileInfo.query() as any)
            .findById(Number(existingTemplate.FileInfoId));
          if (!fileInfoUpdate) {
            throw new Error(`FileInfo not found for ID: ${existingTemplate.FileInfoId}`);
          }
          await fileInfoUpdate.$query().patch({
            AttachementPath: url,
            Filename: fileName,
            ModifiedBy: Number(getLoginEmployeeId(res)),
            // ModifiedDate: now
          });
          // Update existing template
          const templateUpdate = await (DeductionSAPTemplate.query() as any)
            .findById(Number(existingTemplate.DeductionTemplateId));
          if (!templateUpdate) {
            throw new Error(`Template not found for ID: ${existingTemplate.DeductionTemplateId}`);
          }
          result = await templateUpdate.$query().patch({
            TemplateStatus: 'Completed',
            ModifiedBy: Number(getLoginEmployeeId(res)),
            // ModifiedDate: now
          }).returning('*');
          if (!result || result.length === 0) {
            throw new Error('Failed to update template - no rows affected');
          }
        } catch (error: any) {
          console.error('Error updating existing template:', {
            error: error.message,
            stack: error.stack,
            templateId: existingTemplate?.DeductionTemplateId,
            fileInfoId: existingTemplate?.FileInfoId
          });
          throw new Error(`Failed to update existing template: ${error.message}`);
        }
      } else {
        // Create new file info and template
      const fileInfo = await (FileInfo.query() as any)
        .insert({
          AttachementPath: url,
          Filename: fileName,
        })
        .returning('*');

        result = await (DeductionSAPTemplate.query() as any).insert({
        TemplateName: fileInfo.Filename,
        FileInfoId: fileInfo.FileInfoId,
            DeductedPayrollPeriodId: Number(deductedPayrollPeriodId),
        TemplateStatus: 'Completed',
        IsFinalData: 0,
        CreatedBy: Number(getLoginEmployeeId(res)),
        ModifiedBy: Number(getLoginEmployeeId(res)),
      }).returning('*');
      }

      res.status(StatusCodes.OK).json(
        successResponse(
          existingTemplate ? SUCCESS_MESSAGES.DEDUCTION.UPDATED : SUCCESS_MESSAGES.DEDUCTION.CREATED,
          { template: result },
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }

  public async exportPaybackSAPTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate, paybackPayrollPeriodId } = req.body as { startDate?: string; endDate?: string; paybackPayrollPeriodId?: number; };

      if (!startDate || !endDate) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(ERROR_MESSAGES.REQUIRED, "startDate and endDate are required", StatusCodes.BAD_REQUEST)
        );
        return;
      }

      if (!paybackPayrollPeriodId) {
        res.status(StatusCodes.BAD_REQUEST).json(
          errorResponse(ERROR_MESSAGES.REQUIRED, "Payback Payroll Period is required", StatusCodes.BAD_REQUEST)
        );
        return;
      }

      const start = moment(startDate, 'YYYY-MM-DD', true);
      const end = moment(endDate, 'YYYY-MM-DD', true);

      // Check if template with same parameters already exists
      const rangeStr = start.isSame(end) ? start.format('YYYY-MM-DD') : `${start.format('YYYY-MM-DD')}_to_${end.format('YYYY-MM-DD')}`;
      const fileName = `Payback_${rangeStr}.csv`;

      // Look for existing template with same parameters
      const existingTemplate = await (PaybackSAPTemplate.query() as any)
        .where('TemplateName', fileName)
        .where('PaybackPayrollPeriodId', Number(paybackPayrollPeriodId))
        .first();

      const records = await DailyTrack.query()
        .select(
          'EmployeeId',
          'Name',
          'TAStatus',
          'IsCompleted',
          'Date',
          'PaybackStatus',
          'PaybackDate'
        )
        .modify('active')
        .where('PaybackStatus', 'Paid')
        .where('PaybackPayrollPeriodId',Number(paybackPayrollPeriodId))
        // .whereBetween('Date', [start.format('YYYY-MM-DD'), end.format('YYYY-MM-DD')]);
	//.whereBetween('PaybackDate', [start.format('YYYY-MM-DD'), end.format('YYYY-MM-DD')]);

      const rows = records.map((r: any) => ({
        NewNumber: r.EmployeeId,
        // EmployeeName: r.Name,
        // TAStatus: r.TAStatus,
        Code: 1,
        Start: moment(r.Date).format('YYYYMMDD'),
        End: moment(r.Date).format('YYYYMMDD'),
        Codes: "0123",
        // RecordType: r.PaybackStatus,

      }));

      if (!rows.length) {
        res.status(StatusCodes.OK).json(
          successResponse(SUCCESS_MESSAGES.PAYBACK.RETRIEVED, { message: 'No data found for given range', count: 0 }, StatusCodes.OK)
        );
        return;
      }

      // Generate CSV content from the data
      const ws = XLSX.utils.json_to_sheet(rows, {
        header: ['NewNumber', 'Code', 'Start', 'End', 'Codes'],
      });
      const csvContent = XLSX.utils.sheet_to_csv(ws);

      // Add UTF-8 BOM for Excel compatibility
      const BOM = '\uFEFF';
      const csvWithBOM = BOM + csvContent;

      const tempDir = path.join(process.cwd(), 'uploads', 'tmp');
      await fs.promises.mkdir(tempDir, { recursive: true });
      const filePath = path.join(tempDir, fileName);
      await fs.promises.writeFile(filePath, csvWithBOM, 'utf-8');

      const blobName = `mytravel/paybacks/${fileName}`;
      const { url } = await azureStorageService.uploadLocalFile(
        filePath,
        blobName,
        'text/csv'
      );

      try {
        await fs.promises.unlink(filePath);
      } catch (error) {
        console.error('Error deleting temp file:', error);
      }

      let result;
      if (existingTemplate) {
        try {
          if (!existingTemplate.FileInfoId) {
            throw new Error('FileInfoId is missing in existing template');
          }
          
          // Update existing file info
          const fileInfoUpdate = await (FileInfo.query() as any)
            .findById(Number(existingTemplate.FileInfoId));
            
          if (!fileInfoUpdate) {
            throw new Error(`FileInfo not found for ID: ${existingTemplate.FileInfoId}`);
          }
          
          await fileInfoUpdate.$query().patch({
            AttachementPath: url,
            Filename: fileName,
            ModifiedBy: Number(getLoginEmployeeId(res))
          });

         
          
          result = await existingTemplate.$query().context({user: res}).patch({
            TemplateStatus: 'Completed',
            ModifiedBy: Number(getLoginEmployeeId(res))
          }).returning('*');
          
          if (!result || result.length === 0) {
            throw new Error('Failed to update template - no rows affected');
          }
          
        } catch (error: any) {
          console.error('Error updating existing template:', {
            error: error.message,
            stack: error.stack,
            templateId: existingTemplate?.PaybackTemplateId,
            fileInfoId: existingTemplate?.FileInfoId
          });
          throw new Error(`Failed to update existing template: ${error.message}`);
        }
      } else {
        // Create new file info and template
      const fileInfo = await (FileInfo.query() as any)
        .insert({
          AttachementPath: url,
          Filename: fileName,
        })
        .returning('*');

        result = await (PaybackSAPTemplate.query() as any).insert({
        TemplateName: fileInfo.Filename,
        FileInfoId: fileInfo.FileInfoId,
          PaybackPayrollPeriodId: Number(paybackPayrollPeriodId),
        TemplateStatus: 'Completed',
        IsFinalData: 0,
        CreatedBy: Number(getLoginEmployeeId(res)),
        ModifiedBy: Number(getLoginEmployeeId(res)),
      }).returning('*');
      }

      res.status(StatusCodes.OK).json(
        successResponse(
          existingTemplate ? SUCCESS_MESSAGES.PAYBACK.UPDATED : SUCCESS_MESSAGES.PAYBACK.CREATED,
          { template: result },
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }
  public async deleteDeductionSAPTemplateById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.DEDUCTION.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }

      const existing = await DeductionSAPTemplate.query().findById(numericId);
      if (!existing) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.DEDUCTION.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      }

      await DeductionSAPTemplate.query().deleteById(numericId);

      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.DEDUCTION.DELETED,
          { DeductionTemplateId: numericId },
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }

  public async deletePaybackSAPTemplateById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if (isNaN(numericId)) {
        res.status(StatusCodes.INVALID_PARAMS).json(
          errorResponse(
            ERROR_MESSAGES.PAYBACK.INVALID_ID,
            ERROR_MESSAGES.INVALID,
            StatusCodes.INVALID_PARAMS
          )
        );
        return;
      }

      const existing = await PaybackSAPTemplate.query().findById(numericId);
      if (!existing) {
        res.status(StatusCodes.NOT_FOUND).json(
          errorResponse(
            ERROR_MESSAGES.PAYBACK.NOT_FOUND,
            ERROR_MESSAGES.NOT_FOUND,
            StatusCodes.NOT_FOUND
          )
        );
        return;
      }

      await PaybackSAPTemplate.query().deleteById(numericId);

      res.status(StatusCodes.OK).json(
        successResponse(
          SUCCESS_MESSAGES.PAYBACK.DELETED,
          { PaybackTemplateId: numericId },
          StatusCodes.OK
        )
      );
    } catch (error) {
      next(error);
    }
  }
  
  static formatToUTC(value: any): string {
    if (!value) return ''; // Handle null or undefined cases
    const utcDate = moment.utc(value);
    return `${utcDate.format('DD/MM/YYYY')} `;
  }
}

export default new SapTemplateController();