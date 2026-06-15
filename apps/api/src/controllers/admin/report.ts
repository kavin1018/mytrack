import { Request, Response, NextFunction } from 'express';
import { errorResponse, getResponse, successResponse } from '@utils/responseHandler';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from "@utils/statusCodes";
import { getCurrentApprovers } from '@utils/getApprover';

import { getLoginEmployeeId, getNewReferenceNo, pageSortHelper, searchAcrossAllKeys } from '@utils/helper';
import { getEmployeeById, getEmployeeByIdwithDateJoin } from '@root/utils/getEmployeebyId';
import DailyTrack from '@root/models/dailyTrack';
import moment from 'moment';
import { azureStorageService } from '@root/utils/azurestorage';
import FileInfo from '@root/models/FileInfo';
import { getDailyById } from '@root/utils/getbyId';
import UpdatedTimeInOut from '@root/models/updatedTimeInOut';
import { generateWorkflow, getPendingWorkflow } from '@root/services/workflowService';
import { addToSubmission } from '@root/utils/addToSubmission';
import { addToTodo } from '@root/utils/addToTodo';
import Submission from '@root/models/submissions';
import shiftChild from '@root/models/shiftChild';
import { NotificationToRequestor } from '@root/utils/sendNotification';
import { string } from 'yup';
import SettingDayStatus from '@root/models/settingDayStatus';
import Todo from '@root/models/todos';
import Workflow from '@root/models/workflow';
import Employee from '@root/models/employees';
import CostCentreNew from '@root/models/costCentresNew';
import CostCentre from '@root/models/costCentres';
import DayStatus from '@root/models/dayStatus';
import ExcludeStaff from '@root/models/excludeStaff';
import Group from '@root/models/groups';
import ExcludeGroup from '@root/models/excludeGroup';
import ExcludeGrade from '@root/models/excludeGrade';
import { formatCreatedDateOnly, toHHmm } from '@root/utils/dateformat';
import { WorkflowApprover } from '@root/models/workflowApprover';
import Leave from '@root/models/leaves';
import Travel from '@root/models/travel';
import LeaveTrack from '@root/models/leaveTrack';
import TravelTrack from '@root/models/travelTrack';
import { leaveCategories } from '@root/constants';
import { DatabaseOptimizer } from '@utils/databaseOptimizer';
import { chunk, isUndefined } from 'lodash';
import { pipeline } from 'stream';
import { Transform } from 'stream';
import dayjs from 'dayjs';
import { promisify } from 'util';
import Staff from '@root/models/staffs';
const asyncPipeline = promisify(pipeline);
import * as XLSX from 'xlsx';
import { triggerMail } from '@root/utils/email';

interface IDailyTrackRow {
  DailyTrackId: number;
  EmployeeId: number;
  Name: string;
  Group?: string;
  Grade?: string;
  Date: string;
  Day?: string;
  DayStatusId?: number;
  Reason?: string;
  TAstatus?: string;
  IsCompleted?: number;
  Shift?: string;
  DeductionStatus?: string;
  DeductionDate?: string;
  CostCentreCode?: string;
  CostCentreName?: string;
  Division?: string;
  eType?: string;
  SAPDCode?: string;
  sFTPActive?: number;
  ShiftTimeIn?: string;
  ShiftTimeOut?: string;
  TrackTimeIn?: string;
  TrackTimeOut?: string;
  UpdateTimeIn?: string;
  UpdateTimeOut?: string;
  Justification?: string;
  TrackedWorkingHours?: string;
  ReferenceNo?: string;
  SubmissionId?: string;
  LeaveTrack?: any;
  TravelTrack?: any;
}

class ReportController {

  public async getattendance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

      const {
        pageNumber,
        perPage,
        offset,
        sortColumn,
        sortOrder
      } = pageSortHelper(req.query, ['Date']);

      let sapdCodes: string[] = [];
      if (req.query.sapdName != null) {
        const sapdName = String(req.query.sapdName);
        const sapdRecords = await Employee.query()
          .distinct('SAPDName', 'SAPDCode')
          .where('SAPDName', sapdName);

        sapdCodes = Array.from(new Set(sapdRecords.map(record => record.SAPDCode)));
      }
      /** -------------------------------
       *  1️⃣ Parse query parameters safely
       *  ------------------------------ */
      const filters = {
        keyword: req.query.keyword != null ? String(req.query.keyword) : undefined,
        sapdCodes: sapdCodes,
        costCentreCode: req.query.costCentreCode != null ? String(req.query.costCentreCode) : undefined,
        sFTPActive: req.query.sFTPActive != null ? Number(req.query.sFTPActive) : undefined,
        eTypes: ReportController.parseArrayFilter(req.query.eTypes),
        leaveTypeIds: ReportController.parseArrayFilter(req.query.leaveTypeIds),
        travelTypeIds: ReportController.parseArrayFilter(req.query.travelTypeIds),
        leaveApprovalStatus: req.query.leaveApprovalStatus != null ? String(req.query.leaveApprovalStatus) : undefined,
        travelApprovalStatus: req.query.travelApprovalStatus != null ? String(req.query.travelApprovalStatus) : undefined,
        taStatus: ReportController.parseArrayFilter(req.query.taStatus),
        isCompleted: req.query.isCompleted != null ? Number(req.query.isCompleted) : undefined,
        employeeIds: ReportController.parseArrayFilter(req.query.employeeIds),
        dayStatusId: ReportController.parseArrayFilter(req.query.dayStatusId),
        isExcludePOR: req.query.isExcludePOR ? Number(req.query.isExcludePOR) : 0,
        startDate: (req.query.startDate) ? req.query.startDate.toString() : moment().subtract(30, 'days').format('YYYY-MM-DD'),
        endDate: (req.query.endDate) ? req.query.endDate.toString() : moment().format('YYYY-MM-DD'),
        sendMail: (req.query.SendMail) ? Number(req.query.SendMail) : 0,
        employeeStatus: (req.query.employeeStatus) ? req.query.employeeStatus.toString() : undefined,
        deductedPayrollPeriodId: (req.query.deductedPayrollPeriodId) ? Number(req.query.deductedPayrollPeriodId) : 0,
        paybackPayrollPeriodId: (req.query.paybackPayrollPeriodId) ? Number(req.query.paybackPayrollPeriodId) : 0
      };

      /** -------------------------------------
       *  2️⃣ Early-exit checks via COUNT (no ID arrays)
       *  ------------------------------------ */
      // If leaveApprovalStatus filter is provided, verify at least one matching record exists
      if (filters.leaveApprovalStatus && filters.leaveTypeIds.length === 0) {
        const leaveApprovalCount = await LeaveTrack.query()
          .modify('active')
          .where('ApprovalStatus', filters.leaveApprovalStatus === 'Pending' ? 'Submitted' : filters.leaveApprovalStatus)
          .whereBetween('Date', [filters.startDate, filters.endDate])
          .resultSize();
        if (leaveApprovalCount === 0) {
          res.status(StatusCodes.OK).json(successResponse('Attendance Retrieved Successfully', [], StatusCodes.OK));
          return;
        }
      }

      // If travelApprovalStatus filter is provided, verify at least one matching record exists
      if (filters.travelApprovalStatus && filters.travelTypeIds.length === 0) {
        const travelApprovalCount = await TravelTrack.query()
          .modify('active')
          .where('ApprovalStatus', filters.travelApprovalStatus === 'Pending' ? 'Submitted' : filters.travelApprovalStatus)
          .whereBetween('Date', [filters.startDate, filters.endDate])
          .resultSize();
        if (travelApprovalCount === 0) {
          res.status(StatusCodes.OK).json(successResponse('Attendance Retrieved Successfully', [], StatusCodes.OK));
          return;
        }
      }

      /** -------------------------------------
       *  3️⃣ Base DailyTrack query
       *  ------------------------------------ */
      let query = DailyTrack.query()
        .select(
          'DailyTrack.DailyTrackId',
          'DailyTrack.EmployeeId',
          'DailyTrack.Name',
          'DailyTrack.Group',
          'DailyTrack.Grade',
          'DailyTrack.Date',
          'DailyTrack.Day',
          'DailyTrack.DayStatusId',
          'DailyTrack.Reason',
          'DailyTrack.TAStatus',
          'DailyTrack.IsCompleted',
          'DailyTrack.Shift',
          'DailyTrack.DeductionStatus',
          'DailyTrack.DeductionSalaryMonth',
          'DailyTrack.DeductionDate',
          'DailyTrack.CreatedBy',
          'DailyTrack.ModifiedBy',
          'DailyTrack.CreatedDate',
          'DailyTrack.ModifiedDate',
          'DailyTrack.CostCentreCode as CostCentreCode',
          'DailyTrack.CostCentreName as CostCentreName',
          'DailyTrack.SAPDName as Division',
          'DailyTrack.eType',
          'DailyTrack.SAPDCode',
          'DailyTrack.sFTPActive',
          'DailyTrack.ShiftTimeIn',
          'DailyTrack.ShiftTimeOut',
          'DailyTrack.TrackTimeIn',
          'DailyTrack.TrackTimeOut',
          'DailyTrack.TrackStatus',
          'DailyTrack.UpdateTimeIn',
          'DailyTrack.UpdateTimeOut',
          'DailyTrack.Justification',
          'DailyTrack.TrackedWorkingHours',
          'DailyTrack.ScheduledWorkingHours',
          'DailyTrack.ReferenceNo',
          'DailyTrack.SubmissionId',
          'DailyTrack.DeductedPayrollPeriodId',
          'DailyTrack.PaybackPayrollPeriodId',
          'DailyTrack.PaybackDate',
        )
        .where('DailyTrack.Status', 1)
        .whereBetween('DailyTrack.Date', [filters.startDate, filters.endDate])
        .withGraphFetched('[LeaveTrack(selectLeaveFields), TravelTrack(selectTravelFields), DeductedPayrollPeriod, PaybackPayrollPeriod,IncompleteStatus]')
        .modifiers({
          selectLeaveFields(builder) {
            builder
              .select(
                'DailyTrackId',
                'LeaveId',
                'LeaveTypeId',
                'LeaveTypeName',
                'ApprovalStatus',
                'Date',
                'ReferenceNo',
                'StartCategory',
                'EndCategory',
                'SubmissionId'
              )
              .modify('active')
              .whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved']);

            if (filters.leaveApprovalStatus) {
              builder.where(
                'ApprovalStatus',
                filters.leaveApprovalStatus === 'Pending'
                  ? 'Submitted'
                  : filters.leaveApprovalStatus
              );
            }
          },
          selectTravelFields(builder) {
            builder
              .select(
                'DailyTrackId',
                'TravelId',
                'TravelTypeId',
                'TravelTypeName',
                'SubmissionId',
                'ApprovalStatus',
                'Date',
                'ReferenceNo'
              )
              .modify('active')
              .whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved']);

            if (filters.travelApprovalStatus) {
              builder.where(
                'ApprovalStatus',
                filters.travelApprovalStatus === 'Pending'
                  ? 'Submitted'
                  : filters.travelApprovalStatus
              );
            }
          }
        });

      //NEW
      if (filters.employeeStatus === 'Active') {
        // Join with Employee table to check contract duration
        query
          .leftJoin('Employee', 'DailyTrack.EmployeeId', 'Employee.EmployeeId')
          .where('Employee.sFTPActive', 1)
          .where(function () {
            // DateJoin should be <= DailyTrack.Date (employee joined before or on attendance date)
            this.whereRaw('Employee.DateJoin <= DailyTrack.Date');
          })
          .where(function () {
            // DateEnd should be NULL or >= DailyTrack.Date (contract hasn't ended or ended after attendance date)
            this.where(function () {
              this.whereNull('Employee.DateEnd')
                .orWhereRaw('Employee.DateEnd >= DailyTrack.Date');
            });
          });
      }

      /** -------------------------------------
       *  4️⃣ Apply dynamic filters
       *  ------------------------------------ */
      if (filters.sapdCodes.length > 0) query.whereIn('DailyTrack.SAPDCode', filters.sapdCodes);
      if (filters.costCentreCode) query.where('DailyTrack.CostCentreCode', filters.costCentreCode);
      if (filters.sFTPActive !== undefined) query.where('DailyTrack.sFTPActive', filters.sFTPActive);
      if (filters.eTypes.length > 0) query.whereIn('DailyTrack.eType', filters.eTypes);
      if (filters.taStatus.length > 0) query.whereIn('DailyTrack.TAStatus', filters.taStatus.map(status => status === 'Pending' ? 'Submitted' : status));
      if (filters.isCompleted !== undefined) query.where('DailyTrack.IsCompleted', filters.isCompleted);
      if (filters.deductedPayrollPeriodId != 0) query.where('DailyTrack.DeductedPayrollPeriodId', filters.deductedPayrollPeriodId);
      if (filters.paybackPayrollPeriodId != 0) query.where('DailyTrack.PaybackPayrollPeriodId', filters.paybackPayrollPeriodId);

      // Apply leave/travel ID filters via EXISTS subqueries (avoids SQL Server 2100-parameter limit)
      const needsLeaveFilter = filters.leaveTypeIds.length > 0 || (filters.leaveApprovalStatus && filters.leaveTypeIds.length === 0);
      const needsTravelFilter = filters.travelTypeIds.length > 0 || (filters.travelApprovalStatus && filters.travelTypeIds.length === 0);

      if (needsLeaveFilter || needsTravelFilter) {
        query.where(qb => {
          if (needsLeaveFilter) {
            qb.orWhereExists(
              LeaveTrack.query()
                .modify('active')
                .whereRaw('[LeaveTrack].[DailyTrackId] = [DailyTrack].[DailyTrackId]')
                .whereBetween('Date', [filters.startDate, filters.endDate])
                .modify((builder) => {
                  if (filters.leaveTypeIds.length > 0) {
                    builder.whereIn('LeaveTypeId', filters.leaveTypeIds);
                  }
                  if (filters.leaveApprovalStatus) {
                    builder.where('ApprovalStatus', filters.leaveApprovalStatus === 'Pending' ? 'Submitted' : filters.leaveApprovalStatus);
                  } else {
                    builder.whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved']);
                  }
                })
            );
          }
          if (needsTravelFilter) {
            qb.orWhereExists(
              TravelTrack.query()
                .modify('active')
                .whereRaw('[TravelTrack].[DailyTrackId] = [DailyTrack].[DailyTrackId]')
                .whereBetween('Date', [filters.startDate, filters.endDate])
                .modify((builder) => {
                  if (filters.travelTypeIds.length > 0) {
                    builder.whereIn('TravelTypeId', filters.travelTypeIds);
                  }
                  if (filters.travelApprovalStatus) {
                    builder.where('ApprovalStatus', filters.travelApprovalStatus === 'Pending' ? 'Submitted' : filters.travelApprovalStatus);
                  } else {
                    builder.whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved']);
                  }
                })
            );
          }
        });
      }


      // Handle DayStatusId logic — use EXISTS subqueries for leave(7)/travel(6) to avoid param limit
      if (filters.dayStatusId && filters.dayStatusId.length > 0) {
        // Convert to array if it's not already one
        const statusIds = Array.isArray(filters.dayStatusId)
          ? filters.dayStatusId.map(id => String(id))
          : [String(filters.dayStatusId)];

        // Handle special cases for leave (7) and travel (6) statuses via EXISTS
        if (statusIds.includes('7')) {
          query.whereExists(
            LeaveTrack.query()
              .modify('active')
              .whereRaw('[LeaveTrack].[DailyTrackId] = [DailyTrack].[DailyTrackId]')
              .whereBetween('Date', [filters.startDate, filters.endDate])
              .whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved'])
              .modify((builder) => {
                // If leaveTypeIds were provided, narrow further
                if (filters.leaveTypeIds.length > 0) {
                  builder.whereIn('LeaveTypeId', filters.leaveTypeIds);
                }
              })
          );
        } else if (statusIds.includes('6')) {
          query.whereExists(
            TravelTrack.query()
              .modify('active')
              .whereRaw('[TravelTrack].[DailyTrackId] = [DailyTrack].[DailyTrackId]')
              .whereBetween('Date', [filters.startDate, filters.endDate])
              .whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved'])
              .modify((builder) => {
                // If travelTypeIds were provided, narrow further
                if (filters.travelTypeIds.length > 0) {
                  builder.whereIn('TravelTypeId', filters.travelTypeIds);
                }
              })
          );
        } else {
          // Filter out special statuses (7 and 6) and convert to numbers
          const regularStatusIds = statusIds
            .filter(id => !['7', '6'].includes(id))
            .map(id => Number(id));

          if (regularStatusIds.length > 0) {
            query.whereIn('DailyTrack.DayStatusId', regularStatusIds);
          }
        }
      } else if (filters.isExcludePOR) {
        query.whereNotIn('DailyTrack.DayStatusId', [8, 9, 10]);
      }

      // Employee filtering with exclusion
      const excludeData = await DatabaseOptimizer.getExcludeData();
      const excludeIds = excludeData.staff.map((e: any) => e.EmployeeId);
      if (filters.employeeIds.length > 0) query.whereIn('DailyTrack.EmployeeId', filters.employeeIds);
      if (excludeIds.length > 0) query.whereNotIn('DailyTrack.EmployeeId', excludeIds);

      /** -------------------------------------
       *  5️⃣ Execute query
       *  ------------------------------------ */
      query.orderBy(['DailyTrack.Date', 'DailyTrack.EmployeeId']);

      // For email export, fetch all records without pagination limits
      const records = filters.sendMail === 1
        ? await query
        : await query.offset(offset).limit(perPage);

      const total = await query.clone().resultSize();

      if (!records.length) {
        res.status(StatusCodes.OK).json(successResponse('Attendance Retrieved Successfully', [], StatusCodes.OK));
        return
      }

      /** -------------------------------------
       *  6️⃣ Enrich data (lightweight)
       *  ------------------------------------ */
      const enrichedData = records.map((row: any) => ({
        DailyTrackId: row.DailyTrackId,
        EmployeeId: row.EmployeeId,
        Name: row.Name,
        Department: `${row.CostCentreCode || ''} - ${row.CostCentreName || ''}`,
        Division: row.Division || '',
        Group: row.Group || '',
        EType: row.eType || '',
        Grade: row.Grade || '',
        Date: row.Date,
        FormattedDate: moment(row.Date).format('DD/MM/YYYY'),
        Day: row.Day || '',
        DayStatusId: row.DayStatusId || 0,
        TrackStatus: row.TrackStatus || '',
        ReferenceNo: row.ReferenceNo || '',
        TrackTimeIn: ReportController.formatTime(row.TrackTimeIn) || '0.00',
        TrackTimeOut: ReportController.formatTime(row.TrackTimeOut) || '0.00',
        TrackedWorkingHours: ReportController.formatTime(row.TrackedWorkingHours) || '0.00',
        UpdatedTimeIn: ReportController.formatTime(row.UpdateTimeIn) || '0.00',
        UpdatedTimeOut: ReportController.formatTime(row.UpdateTimeOut) || '0.00',
        Justification: row.Justification || '',
        sFTPActive: row.sFTPActive ? 1 : 0,
        Reason: (row.Reason || '').trim(),
        TAstatus: row.TAStatus || '',
        IsCompleted: row.IsCompleted ? 1 : 0,
        DeductionStatus: row.DeductionStatus || 'Pending',
        Shift: (row.Shift || '').trim(),
        DeductionSalaryMonth: row.DeductionDate ? moment(row.DeductionDate).format('MMMM') : '',
        DeductionYear: row.DeductionDate ? moment(row.DeductionDate).year() : null,
        SubmissionId: row.SubmissionId || 0,
        LeaveTrack: row.LeaveTrack || [],
        TravelTrack: row.TravelTrack || [],
        DeductedPayrollPeriod: row.DeductedPayrollPeriod || {},
        PaybackPayrollPeriod: row.PaybackPayrollPeriod || {},
        PaybackPayrollPeriodId: row.PaybackPayrollPeriodId || 0,
        DeductedPayrollPeriodId: row.DeductedPayrollPeriodId || 0,
        IncompleteStatusInfo: row.IncompleteStatus || {},
        PaybackSalaryMonth: row.PaybackDate ? moment(row.PaybackDate).format('MMMM') : '',
        PaybackYear: row.PaybackDate ? moment(row.PaybackDate).year() : null,
        DeductionDate: row.DeductionDate ? row.DeductionDate : '',
        PaybackDate: row.PaybackDate ? row.PaybackDate : '',
      }));
      // Optional: Send current filtered data as Excel to logged-in user
      if (filters.sendMail === 1) {
        try {
          console.log('[getattendance] SendMail=1 detected. Preparing Excel for email...');
          const wb = XLSX.utils.book_new();
          // Build custom headers and rows
          const headers = [
            'Employee Id',
            'Name',
            'T&A Date',
            'Day',
            'Time In',
            'Time Out',
            'Total Hours',
            'Day Status',
            'T&A Status',
            'Leave/Travel Reference',
            'Updated Time In',
            'Updated Time Out',
            'Reason',
            'Justification',
            'Month of Deduction',
            'Month of Payback',
            'Division',
            'Group',
            'Cost Center',
            'Employee Status',
            'Employee Type',
          ];
          const rows = enrichedData.map((r: any) => ({
            'Employee Id': r.EmployeeId,
            'Name': r.Name,
            'T&A Date': r.FormattedDate,
            'Day': r.Day,
            'Time In': r.TrackTimeIn,
            'Time Out': r.TrackTimeOut,
            'Total Hours': r.TrackedWorkingHours,
            'Day Status': r.TrackStatus,
            'T&A Status': (() => {
              const allowedTAStatuses = ['Submitted', 'Approved', 'Verified', 'Pending'];
              const taStatus = (r.TAstatus || '').trim();
              if (allowedTAStatuses.includes(taStatus)) {
                const parts = [r.TrackStatus, r.Reason, taStatus].filter(Boolean);
                return parts.join(' - ');
              }
              return '';
            })(),
            'IsCompleted': r.IsCompleted,
            'Leave/Travel ReferenceNo': (([...(r.LeaveTrack || []).map((t: any) => t.ReferenceNo).filter(Boolean), ...(r.TravelTrack || []).map((t: any) => t.ReferenceNo).filter(Boolean)]).filter((v: any, i: number, a: any[]) => a.indexOf(v) === i).join(', ')) || '',
            'Updated Time In': r.UpdatedTimeIn,
            'Updated Time Out': r.UpdatedTimeOut,
            'Reason': r.Reason,
            'Justification': r.Justification,
            'Month of Deduction': r.DeductionSalaryMonth,
            'Month of Payback': '',
            'Division': r.Division,
            'Group': r.Group,
            'Cost Center': r.Department,
            'Employee Status': r.sFTPActive ? 'Active' : 'Inactive',
            'Employee Type': r.EType,
          }));
          const ws = XLSX.utils.json_to_sheet(rows, { header: headers });

          headers.forEach((header, index) => {
            const cellAddress = XLSX.utils.encode_cell({ c: index, r: 0 });
            const cell = ws[cellAddress];
            if (cell) {
              cell.s = {
                ...(cell.s || {}),
                font: {
                  ...(cell.s?.font || {}),
                  bold: true,
                },
              };
            }
          });

          XLSX.utils.book_append_sheet(wb, ws, 'Attendance');

          const rangeStr = `${moment(filters.startDate).format('YYYY-MM-DD')}_to_${moment(filters.endDate).format('YYYY-MM-DD')}`;
          const fileName = `Attendance_${rangeStr}.xlsx`;
          const base64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
          console.log(`[getattendance] Excel generated. rows=${enrichedData.length}, filename=${fileName}, base64Length=${base64.length}`);

          // // Save a local copy so you can view the generated Excel file
          // const tempDir = path.join(process.cwd(), 'uploads', 'tmp');
          // await fs.promises.mkdir(tempDir, { recursive: true });
          // const filePath = path.join(tempDir, fileName);
          // XLSX.writeFile(wb, filePath);
          // console.log(`[getattendance] Temp Excel saved at: ${filePath}`);

          const loginEmployeeId = Number(getLoginEmployeeId(res));
          const employee = await getEmployeeById(loginEmployeeId as any);
          const toEmail = employee?.Email;

          if (toEmail) {
            console.log(`[getattendance] Sending email to: ${toEmail}`);
            const dateRange = `${moment(filters.startDate).format('DD/MM/YYYY')} to ${moment(filters.endDate).format('DD/MM/YYYY')}`;
            await triggerMail(
              'Attendance Detail Report for TimeSheet',
              [loginEmployeeId],
              {
                EmployeeName: employee?.Name || '',
                DateRange: dateRange,
                ExcelTableContent: `Please find attached the detailed attendance report for ${dateRange}.`,
                _attachments: [{
                  name: fileName,
                  content: base64,
                  contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                }]
              }
            );
            console.log('[getattendance] Email dispatch requested successfully.');
          } else {
            console.warn('[getattendance] Skipping email: could not resolve recipient email from login employee.');
          }
        } catch (e) {
          // Non-blocking: log and continue returning API data
          console.error('Failed to send attendance export email:', e);
        }
      }

      /** -------------------------------------
       *  7️⃣ Send success response
       *  ------------------------------------ */
      //  res
      //   .status(StatusCodes.OK)
      //   .json(successResponse('Attendance Retrieved Successfully', enrichedData, StatusCodes.OK, enrichedData.length));
      //   return

      res.status(StatusCodes.OK).json(getResponse(
        'Attendance Retrieved Successfully',
        enrichedData,
        StatusCodes.OK,
        pageNumber,
        perPage,
        total,
        filters.keyword,
        sortColumn,
        sortOrder
      ));


    } catch (error) {
      next(error);
    }
  }

  public async getSubcontractorReport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      let sapdCodes: string[] = [];
      if (req.query.sapdName != null) {
        const sapdName = String(req.query.sapdName);
        const sapdRecords = await Employee.query()
          .distinct('SAPDName', 'SAPDCode')
          .where('SAPDName', sapdName);

        sapdCodes = Array.from(new Set(sapdRecords.map(record => record.SAPDCode)));
      }
      const filters = {
        startDate: req.query.startDate?.toString() || moment().subtract(30, 'days').format('YYYY-MM-DD'),
        endDate: req.query.endDate?.toString() || moment().format('YYYY-MM-DD'),
        sapdCodes: sapdCodes,
        costCentreCode: req.query.costCentreCode?.toString(),
        employeeIds: ReportController.parseArrayFilter(req.query.employeeIds),
        isExcludePOR: req.query.isExcludePOR ? Number(req.query.isExcludePOR) : 0,
        dayStatusId: req.query.dayStatusId ? req.query.dayStatusId : 0,
        sFTPActive: req.query.sFTPActive ? Number(req.query.sFTPActive) : undefined,
        eTypes: req.query.eTypes ? ReportController.parseArrayFilter(req.query.eTypes) : [],
        companyCodes: req.query.companyCodes ? ReportController.parseArrayFilter(req.query.companyCodes) : undefined,
      }


      // Get subcontractor EMP_CODEs from STAFF (treated as EmployeeId)
      const staffQuery = await Staff.query()
        .select('EMP_CODE')
        // .where('IS_VALID_STAFF', 1)
        .whereIn('CATE_CODE', ['WGO', 'WGOGP/PT'])
        .modify((queryBuilder) => {
          if (filters.companyCodes && filters.companyCodes.length > 0) {
            queryBuilder.whereIn('COM_CODE', filters.companyCodes as string[]);
          }
        })
        .then((rows: any) => rows.map((s: any) => Number(String(s.EMP_CODE).trim())));


      const staffEmployeeIds = staffQuery;
      if (staffEmployeeIds.length === 0) {
        res.status(StatusCodes.OK).json(successResponse('Subcontractor Report Retrieved', [], StatusCodes.OK));
        return;
      }

      // Optional: filter by provided employeeIds (match getattendance parsing)
      const providedEmployeeIds: number[] = Array.isArray(filters.employeeIds)
        ? ReportController.parseArrayFilter(filters.employeeIds)
          .map(v => Number(String(v).trim()))
        : [];

      const effectiveEmployeeIds: number[] = providedEmployeeIds.length > 0
        ? staffEmployeeIds.filter((id: number) => providedEmployeeIds.includes(id))
        : staffEmployeeIds;

      if (effectiveEmployeeIds.length === 0) {
        res.status(StatusCodes.OK).json(successResponse('Subcontractor Report Retrieved', [], StatusCodes.OK));
        return;
      }

      // Build a highly optimized query using SQL Server's OPENJSON to query all employee IDs in a single index-seek query
      const buildDailyTrackQuery = (employeeIds: number[]) => {
        let query = DailyTrack.query()
          .select(
            'DailyTrack.EmployeeId',
            'DailyTrack.Name',
            'DailyTrack.Date',
            'DailyTrack.Day',
            'DailyTrack.TrackTimeIn',
            'DailyTrack.TrackTimeOut',
            'DailyTrack.TAStatus',
            'DailyTrack.IsCompleted',
            'DailyTrack.TrackStatus',
            'DailyTrack.DayStatusId',
            'DailyTrack.SAPDCode',
            'DailyTrack.CostCentreCode',
            'DailyTrack.CostCentreName',
            'DailyTrack.SAPDName as Division',
            'DailyTrack.eType'
          )
          .where('DailyTrack.Status', 1)
          .whereIn('DailyTrack.EmployeeId', DailyTrack.raw("SELECT CAST([value] AS INT) FROM OPENJSON(?)", [JSON.stringify(employeeIds)]) as any)
          .whereBetween('DailyTrack.Date', [filters.startDate, filters.endDate]);

        if (filters.isExcludePOR) query = query.whereNotIn('DailyTrack.DayStatusId', [8, 9, 10]);
        if (filters.dayStatusId) query = query.where('DailyTrack.DayStatusId', Number(filters.dayStatusId));
        if (filters.sFTPActive) query = query.where('DailyTrack.sFTPActive', filters.sFTPActive);
        if (filters.sapdCodes.length > 0) query.whereIn('DailyTrack.SAPDCode', filters.sapdCodes);
        if (filters.costCentreCode) query.where('DailyTrack.CostCentreCode', filters.costCentreCode);
        if (filters.eTypes.length > 0) query.whereIn('DailyTrack.eType', filters.eTypes);
        return query;
      };

      const records = await buildDailyTrackQuery(effectiveEmployeeIds)
        .orderBy(['DailyTrack.Date', 'DailyTrack.EmployeeId']);

      const data = records.map((row: any) => {
        const timeIn = toHHmm(row.TrackTimeIn);
        const timeOut = toHHmm(row.TrackTimeOut);
        const totalHours = ReportController.getHourDifference(timeIn, timeOut);
        return {
          EmployeeId: row.EmployeeId,
          Name: row.Name,
          Date: row.Date ? formatCreatedDateOnly(row.Date) : '',
          FormattedDate: row.Date || '',
          Day: row.Day || '',
          TrackTimeIn: timeIn || '',
          TrackTimeOut: timeOut || '',
          TotalHours: totalHours,
          EstimatedOTHours: 0,
          DayStatus: row.TrackStatus || '',
          TAstatus: row.TAStatus || '',
          IsCompleted: row.IsCompleted || 0,
          TrackStatus: row.TrackStatus || '',
          DayStatusId: row.DayStatusId || '',
          Division: row.Division || '',
          CostCentre: `${row.CostCentreCode || ''} - ${row.CostCentreName || ''}`,
          eType: row.eType || '',
        };
      });

      res.status(StatusCodes.OK).json(successResponse('Subcontractor Report Retrieved', data, StatusCodes.OK, data.length));
    } catch (error) {
      next(error);
    }
  }

  public async getdeductionpayback(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {

      let sapdCodes: string[] = [];
      if (req.query.sapdName != null) {
        const sapdName = String(req.query.sapdName);
        const sapdRecords = await Employee.query()
          .distinct('SAPDName', 'SAPDCode')
          .where('SAPDName', sapdName);

        sapdCodes = Array.from(new Set(sapdRecords.map(record => record.SAPDCode)));
      }
      const numericEmployeeId = Number(getLoginEmployeeId(res));

      const filters = {
        isExcludeMSO: req.query.isExcludeMSO ? req.query.isExcludeMSO : 0,
        reportType: req.query.reportType ? req.query.reportType : '',
        startDate: req.query.startDate?.toString() || moment().subtract(30, 'days').format('YYYY-MM-DD'),
        endDate: req.query.endDate?.toString() || moment().format('YYYY-MM-DD'),
        sapdCodes: sapdCodes,
        costCentreCode: req.query.costCentreCode?.toString(),
        taStatus: (req.query.taStatus) ? req.query.taStatus?.toString() : '',
        isCompleted: (req.query.isCompleted) ? Number(req.query.isCompleted) : undefined,
        employeeIds: (req.query.employeeIds) ? ReportController.parseArrayFilter(req.query.employeeIds) : [],
      }

      console.log('filters', filters);
      // Optional: filter by provided employeeIds (match getattendance parsing)
      const providedEmployeeIds: number[] = Array.isArray(filters.employeeIds)
        ? ReportController.parseArrayFilter(filters.employeeIds)
          .map(v => Number(String(v).trim()))
        : [];

      console.log('providedEmployeeIds', providedEmployeeIds);
      // Build a base query per chunk to avoid SQL Server 2100-parameter limit
      const buildDailyTrackQuery = async (idsChunk: number[]) => {
        let query = DailyTrack.query()
          .select(
            'DailyTrack.EmployeeId',
            'DailyTrack.Name',
            'DailyTrack.Date',
            'DailyTrack.Day',
            'DailyTrack.TrackTimeIn',
            'DailyTrack.TrackTimeOut',
            'DailyTrack.TAStatus',
            'DailyTrack.IsCompleted',
            'DailyTrack.TrackStatus',
            'DailyTrack.DayStatusId',
            'DailyTrack.SAPDCode',
            'DailyTrack.CostCentreCode',
            'DailyTrack.CostCentreName',
            'DailyTrack.SAPDName as Division',
            'DailyTrack.eType',
            'DailyTrack.DeductionStatus',
            'DailyTrack.PaybackStatus',
            'DailyTrack.PaybackPayrollPeriodId',
            'DailyTrack.DeductedPayrollPeriodId',
            'DailyTrack.DeductionDate',
            'DailyTrack.PaybackDate',
            'DailyTrack.ReferenceNo',
          )
          .withGraphFetched('[IncompleteStatus,LeaveTrack,TravelTrack, DeductedPayrollPeriod, PaybackPayrollPeriod]')
          .where('DailyTrack.Status', 1)

          .whereBetween('DailyTrack.Date', [filters.startDate, filters.endDate]);
        if (idsChunk.length > 0) query.whereIn('DailyTrack.EmployeeId', idsChunk);
        if (filters.sapdCodes.length > 0) query.whereIn('DailyTrack.SAPDCode', filters.sapdCodes);
        if (filters.costCentreCode) query.where('DailyTrack.CostCentreCode', filters.costCentreCode);
        if (filters.taStatus) query.where('DailyTrack.TAStatus', filters.taStatus);
        if (filters.isCompleted !== undefined) query.where('DailyTrack.IsCompleted', filters.isCompleted);
        if (filters.isExcludeMSO) query.where('DailyTrack.eType', '!=', 'C');
        if (filters.reportType == 'Deducted') {
          query.where('DailyTrack.DeductionStatus', 'Deducted');
        } else if (filters.reportType == 'Paid') {
          query.where('DailyTrack.PaybackStatus', 'Paid');
        }
        return await query;
      };

      const PARAM_LIMIT = 2000;
      let records: any[] = [];
      if (providedEmployeeIds.length <= PARAM_LIMIT) {
        records = await buildDailyTrackQuery(providedEmployeeIds);
      } else {
        const idChunks = chunk(providedEmployeeIds, 1000);
        const chunkResults = await Promise.all(idChunks.map(ids => buildDailyTrackQuery(ids)));
        records = chunkResults.flat();
      }

      const data = records.map((row: any) => {
        return {
          EmployeeId: row.EmployeeId,
          Name: row.Name,
          Date: row.Date ? formatCreatedDateOnly(row.Date) : '',
          FormattedDate: row.Date || '',
          Day: row.Day || '',
          IncompleteStatusReason: (row.IncompleteDayStatusId) ? row.IncompleteStatus.Reason : '',
          IncompleteStatusId: (row.IncompleteDayStatusId) ? row.IncompleteDayStatusId : 0,
          DayStatus: row.TrackStatus || '',
          TAstatus: row.TAStatus || '',
          IsCompleted: row.IsCompleted || 0,
          TrackStatus: row.TrackStatus || '',
          DayStatusId: row.DayStatusId || '',
          Division: row.Division || '',
          CostCentre: `${row.CostCentreCode || ''} - ${row.CostCentreName || ''}`,
          eType: row.eType || '',
          reportType: filters.reportType,
          DeductionStatus: (row.DeductionStatus) ? row.DeductionStatus : '',
          PaybackStatus: (row.PaybackStatus) ? row.PaybackStatus : '',
          DeductionSalaryMonth: row.DeductionDate ? moment(row.DeductionDate).format('MMMM') : '',
          PayBackSalaryMonth: row.PaybackDate ? moment(row.PaybackDate).format('MMMM') : '',
          DeductionYear: row.DeductionDate ? moment(row.DeductionDate).year() : 0,
          PaybackYear: row.PaybackDate ? moment(row.PaybackDate).year() : 0,
          DeductedPayrollPeriodId: row.DeductedPayrollPeriodId || '',
          DeductedPayrollPeriod: row.DeductedPayrollPeriod || '',
          PaybackPayrollPeriodId: row.PaybackPayrollPeriodId || '',
          PaybackPayrollPeriod: row.PaybackPayrollPeriod || '',
          DeductionDate: row.DeductionDate ? row.DeductionDate : '',
          PaybackDate: row.PaybackDate ? row.PaybackDate : '',
          ReferenceNo: row.ReferenceNo ? row.ReferenceNo : '',
          IncompleteStatusInfo: row.IncompleteStatus ? row.IncompleteStatus : {},
          LeaveTrackInfo: row.LeaveTrack ? row.LeaveTrack : [],
          TravelTrackInfo: row.TravelTrack ? row.TravelTrack : [],
          DeductedPayrollPeriodInfo: row.DeductedPayrollPeriod ? row.DeductedPayrollPeriod : [],
          PaybackPayrollPeriodInfo: row.PaybackPayrollPeriod ? row.PaybackPayrollPeriod : []
        };
      });

      // ----------------------------
      // Pagination
      // ----------------------------
      const totalRecords = data.length;

      // ----------------------------
      // Final Response
      // ----------------------------
      res.status(StatusCodes.OK).json({
        status: "success",
        message: SUCCESS_MESSAGES.DAILY.RETRIEVED,
        statusCode: StatusCodes.OK,
        totalCount: totalRecords,
        data: data
      });

    } catch (error) {
      next(error);
    }
  }


  static getHourDifference(start?: string, end?: string): string {
    if (!start || !end) return '';

    // Parse time strings - handle both "HH:MM" and "H:MM" formats
    const parseTime = (timeStr: string) => {
      const parts = timeStr.split(':');
      if (parts.length !== 2) {
        throw new Error(`Invalid time format: ${timeStr}`);
      }

      const hourStr = parts[0]!;  // Non-null assertion since we checked length
      const minuteStr = parts[1]!; // Non-null assertion since we checked length
      const hour = parseInt(hourStr, 10);
      const minute = parseInt(minuteStr, 10);

      if (isNaN(hour) || isNaN(minute)) {
        throw new Error(`Invalid time format: ${timeStr}`);
      }

      return { hour, minute };
    };

    const startTime = parseTime(start);
    const endTime = parseTime(end);

    // Create Date objects for calculation
    const startDate = new Date(2000, 0, 1, startTime.hour, startTime.minute);
    let endDate = new Date(2000, 0, 1, endTime.hour, endTime.minute);

    // Handle overnight case (end time is next day)
    if (endDate <= startDate) {
      endDate = new Date(2000, 0, 2, endTime.hour, endTime.minute);
    }

    // Calculate difference in milliseconds
    const diffMs = endDate.getTime() - startDate.getTime();

    // Convert to total minutes
    const totalMinutes = Math.floor(diffMs / (1000 * 60));

    // Extract hours and minutes
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  // Helper method to parse array filters
  private static parseArrayFilter(value: any): string[] {
    if (typeof value === 'string') {
      return value.split(',')
        .map(item => item.trim())
        .filter(item => item.length > 0);
    } else if (Array.isArray(value)) {
      return value.map(item => item.toString().trim())
        .filter(item => item.length > 0);
    }
    return [];
  }

  static formatTime = (value: any) => {
    // console.log("time",time)
    if (typeof value === 'string' && value.includes(':')) {
      // Value is like '07:43'
      return moment(value, 'HH:mm').format('h:mm A'); // → '7:43 AM'
    }

    // Handle raw numbers like 743
    let timeStr = String(value).padStart(4, '0');
    return `${timeStr.slice(0, 2)}:${timeStr.slice(2, 4)}`;
  };

}
export default new ReportController();
