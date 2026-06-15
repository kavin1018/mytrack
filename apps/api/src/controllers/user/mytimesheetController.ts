import { Request, Response, NextFunction } from 'express';
import { successResponse, errorResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from '@utils/statusCodes';
import { getLoginEmployeeId } from '@utils/helper';
import DailyTrack from '@root/models/dailyTrack';
import moment from 'moment';

class MyTimesheetController {
  /**
   * Get mytimesheet data for an employee within a date range
   */
  public async getMyTimesheet(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { date, employeeId } = req.query;

      // Validate date parameter
      if (!date || typeof date !== 'string') {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              'Date query parameter is required in format: dd/mm/yyyy-dd/mm/yyyy',
              ERROR_MESSAGES.INVALID,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      // Validate employeeId parameter
      if (!employeeId || typeof employeeId !== 'string') {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              'employeeId query parameter is required',
              ERROR_MESSAGES.INVALID,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      const empId = Number(employeeId);
      
      if (isNaN(empId) || empId <= 0) {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              'Invalid employeeId',
              ERROR_MESSAGES.INVALID,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      // Parse date range - handle multiple dash types
      let startDateStr = '';
      let endDateStr = '';
      
      // Try splitting by various dash types
      const dashTypes = ['-', '–', '—', String.fromCharCode(8211), String.fromCharCode(8212)];
      let parts: string[] = [];
      
      for (const dash of dashTypes) {
        if (date.includes(dash)) {
          parts = date.split(dash);
          break;
        }
      }
      
      if (parts.length !== 2 || !parts[0] || !parts[1]) {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              `Invalid date format. Expected format: dd/mm/yyyy-dd/mm/yyyy`,
              ERROR_MESSAGES.INVALID,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }
      
      startDateStr = parts[0].trim();
      endDateStr = parts[1].trim();

      // Convert dates to YYYY-MM-DD format for database query
      const startDate = moment(startDateStr, 'DD/MM/YYYY', true);
      const endDate = moment(endDateStr, 'DD/MM/YYYY', true);

      if (!startDate.isValid() || !endDate.isValid()) {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              `Invalid date values. Please provide valid dates in DD/MM/YYYY format`,
              ERROR_MESSAGES.INVALID,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      const startDateFormatted = startDate.format('YYYY-MM-DD');
      const endDateFormatted = endDate.format('YYYY-MM-DD');

      // Query DailyTrack table for records in the date range with Employee details
      const dailyTrackRecords = await DailyTrack.query()
        .select(
          'DailyTrack.*',
          'Employee.EmployeeNo',
          'Employee.Name as EmployeeName'
        )
        .leftJoin('Employee', 'DailyTrack.EmployeeId', 'Employee.EmployeeId')
        .where('DailyTrack.Status', 1)
        .where('DailyTrack.EmployeeId', empId)
        .where('DailyTrack.TAStatus', 'Approved')
        .whereBetween('DailyTrack.Date', [startDateFormatted, endDateFormatted])
        .orderBy('DailyTrack.Date', 'asc');

      // Map the records to the required format
      const timesheetData = dailyTrackRecords.map((record: any) => ({
        DailyTrackId: record.DailyTrackId,
        Date: moment(record.Date).format('DD/MM/YYYY'),
        Day: record.Day || moment(record.Date).format('dddd'),
        OTimeIn: MyTimesheetController.formatTime(record.TrackTimeIn),
        OTimeOut: MyTimesheetController.formatTime(record.TrackTimeOut),
        OStatus: record.TrackStatus || '',
        UTimeIn: MyTimesheetController.formatTime(record.UpdateTimeIn),
        UTimeOut: MyTimesheetController.formatTime(record.UpdateTimeOut),
        OutDate: record.OutDate ? moment(record.OutDate).format('DD/MM/YYYY') : '',
        TAStatus: record.TAStatus || '',
        ApprovalStatus: record.TAStatus || '',
        IsCompleted: record.IsCompleted || 0,
        Reason: record.Reason || '',
        Justification: record.Justification || '',
        EmpNo: record.EmployeeId || '',
        EmpName: record.Name || '',
        // Status: record.ApprovalStatusCode || null,
      }));

      // Send response with total count
      res
        .status(StatusCodes.OK)
        .json({
          status: 'success',
          message: 'Data retrieved successfully',
          statusCode: StatusCodes.OK,
          totalCount: timesheetData.length,
          data: timesheetData
        });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Helper method to format time from number to HH:mm format
   */
  private static formatTime(timeValue: number | null | undefined): string {
    if (timeValue == null) return '';

    // Convert number like 743 to "07:43"
    const timeStr = timeValue.toString().padStart(4, '0');

    // Treat "0000"  as empty
    if (timeStr === '0000') return '';

    return `${timeStr.slice(0, 2)}:${timeStr.slice(2, 4)}`;
  }
}


// Hard-coded bearer token for this endpoint only
export const MYTIMESHEET_TOKEN = process.env.MYTIMESHEET_TOKEN || '';

/**
 * Middleware to require the specific bearer token in the Authorization header.
 * Header should be: `Authorization: Bearer <token>`
 */
export function requireMytimesheetToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = (req.header('Authorization') || '').toString();
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(StatusCodes.UNAUTHORIZED).json({ status: 'error', message: 'Unauthorized', statusCode: StatusCodes.UNAUTHORIZED });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (token !== MYTIMESHEET_TOKEN) {
    return res.status(StatusCodes.UNAUTHORIZED).json({ status: 'error', message: 'Unauthorized', statusCode: StatusCodes.UNAUTHORIZED });
  }

  return next();
}

export default new MyTimesheetController();

