import { Request, Response, NextFunction } from 'express';

import DailyTrack from '@root/models/dailyTrack';
import {
  successResponse,
  errorResponse,
  getResponse,
} from '@utils/responseHandler';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@utils/messages';
import { StatusCodes } from '@utils/statusCodes';
import {
  fetchAndFormatRecords,
  getLoginEmployeeId,
  pageSortHelper,
  searchAcrossAllKeys,
} from '@utils/helper';
import { dpStaffTypeKeyArray, dpStaffTypes, leaveCategories, sortSettingUpdatedeductionCols } from '@constants';
import { getEmployeeById } from '@utils/getEmployeebyId';

import moment from 'moment';
import daystatus from './daystatus';
import Daily from '@root/models/daily';
import ShiftChild from '@root/models/shiftChild';
import Employee from '@root/models/employees';
import CostCentre from '@root/models/costCentres';
import CostCentreNew from '@root/models/costCentresNew';
import CodeDetail from '@root/models/codeDetails';
import ExcludeStaff from '@root/models/excludeStaff';
import ExcludeGroup from '@root/models/excludeGroup';
import ExcludeGrade from '@root/models/excludeGrade';
import { raw } from 'objection';
import DayStatus from '@root/models/dayStatus';
import { DatabaseOptimizer } from '@utils/databaseOptimizer';
import { CacheManager } from '@utils/cacheManager';
import LeaveTrack from '@root/models/leaveTrack';
import TravelTrack from '@root/models/travelTrack';
import { getPayrollPeriod } from '@root/services/payrollPeriodService';

// interface UpdatedeductionData {
//   [key: string]: any;
// }
// type UpdatedeductionRow = DailyTrack & {
//   //old
//   CostCentreCode?: string;
//   CostCentreDescription?: string;
//   Department?: string;
//   Division?: string;
//   EmployeeGroup?: string;
//   EType?: string;
//   Grade?: string;
// };

// type EmployeeWithJoins = Employee & {
//   Division?: string;
//   Department?: string;
// };

class UpdatedeductionController {


  public async getUpdatededuction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      let sapdCodes: string[] = [];
      if (req.query.sapdName) {
        const sapdName = req.query.sapdName.toString();
        const sapdRecords = await Employee.query()
          .distinct('SAPDName', 'SAPDCode')
          .where('SAPDName', sapdName);

        sapdCodes = Array.from(new Set(sapdRecords.map(record => record.SAPDCode)));
      }
      const {
        keyword,
        employeeIds,
        costCentreCode,
        sapdCode,
        // eTypes,
        staffTypes,
        StartDate,
        EndDate,
        PayrollStartDate,
        PayrollEndDate,
        TAstatus,
        IsCompleted,
        DeductionStatus,
        dayStatusId,
        IsExcludePOR,
        payrollPeriodId,
      } = req.query;

      const { pageNumber, perPage, offset, sortColumn, sortOrder } =
        pageSortHelper(req.query, sortSettingUpdatedeductionCols);

      // Relation loading can be toggled to reduce load

      // OPTIMIZATION 1: Use optimized database operations with caching
      const excludeData = await DatabaseOptimizer.getExcludeData();

      // console.log("excludeData",excludeData);

      // Process exclude data efficiently
      const excludeIds = excludeData.staff.map(es => es.EmployeeId);
      const excludeGradeNames = excludeData.grades
        .map(eg => eg.Type)
        .filter((name): name is string => typeof name === 'string' && name.length > 0);


      const excludeGroupNames = excludeData.groups
        .map(eg => eg.Type)
        .filter((name): name is string => typeof name === 'string' && name.length > 0);



      // Restrict to day statuses where salary deduction is enabled
      const allowedRows = await DatabaseOptimizer.getDayStatusDeductionData();
      let allowedDayStatusIds = allowedRows.map((row: any) => row.DayStatusId);
      if (dayStatusId) {
        const onlyId = Number(dayStatusId);
        allowedDayStatusIds = allowedDayStatusIds.filter((id: number) => id === onlyId);
      } else {
        allowedDayStatusIds = allowedDayStatusIds.filter(id => ![8, 9, 10].includes(id));
      }
      console.log("allowedDayStatusIds", allowedDayStatusIds)
      // If no allowed day statuses remain, return empty
      if (allowedDayStatusIds.length === 0) {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.DEDUCTION.RETRIEVED,
            [],
            StatusCodes.OK,
          ));
        return;
      }

      // Parse primitive filters once
      const staffTypeList = staffTypes ? UpdatedeductionController.parseArrayFilter(staffTypes) : [];
      const employeeIdList = employeeIds ? UpdatedeductionController.parseArrayFilter(employeeIds) : [];
      // console.log("employeeIdList",employeeIdList)
      // Remove excluded employee IDs from the list
      const filteredEmployeeIdList = employeeIdList.filter(id => !excludeIds.includes(Number(id)));
      // console.log("filteredEmployeeIdList",filteredEmployeeIdList)

      // console.log('excludeIds.length',excludeIds.length);


      // // If caller explicitly filtered to 0 employees, return early
      // if (filteredEmployeeIdList.length === 0 && Array.isArray(employeeIds) && (employeeIds as unknown as any[]).length === 0) {
      //   res.status(StatusCodes.OK).json(
      //     successResponse(
      //       SUCCESS_MESSAGES.DEDUCTION.RETRIEVED,
      //       [],
      //       StatusCodes.OK
      //     ));
      //   return;
      // }
      // OPTIMIZATION 5: Build main query with LeaveTrack join for ApprovalStatus

      // let leaveTrackIdsList:any[] = [];
      // let travelTrackIdsList:any[] = [];
      // if(StartDate && EndDate){
      //   const leaveTrackIds = await LeaveTrack.query().modify('active').select('DailyTrackId','ApprovalStatus').whereBetween('Date', [StartDate as string, EndDate as string]).whereIn('ApprovalStatus', ['Submitted', 'Verified']);
      //   const travelTrackIds = await TravelTrack.query().modify('active').select('DailyTrackId','ApprovalStatus').whereBetween('Date', [StartDate as string, EndDate as string]).whereIn('ApprovalStatus', ['Submitted', 'Verified']);

      //    leaveTrackIdsList = leaveTrackIds.map((lt: any) => lt.DailyTrackId);
      //    travelTrackIdsList = travelTrackIds.map((tt: any) => tt.DailyTrackId);
      // }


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
          'DailyTrack.StaffType',
          'DailyTrack.SAPDCode',
          'DailyTrack.SubmissionId',
          'DailyTrack.TrackStatus',
          'DailyTrack.DeductedPayrollPeriodId',
          'DailyTrack.PaybackPayrollPeriodId',
          'DailyTrack.TrackDayStatusId',
          'DailyTrack.ReferenceNo',
          'DailyTrack.IncompleteStatusId',
        )
        .where('DailyTrack.Status', 1)
      // .orderBy(sortColumn, sortOrder);
      query = query.withGraphFetched('[LeaveTrack, TravelTrack, DeductedPayrollPeriod,IncompleteStatus]')
        .modifyGraph('LeaveTrack', builder => {
          builder.whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved']);
        })
        .modifyGraph('TravelTrack', builder => {
          builder.whereIn('ApprovalStatus', ['Submitted', 'Verified', 'Approved']);
        });


      // Apply remaining filters
      if (DeductionStatus) query = query.where('DailyTrack.DeductionStatus', DeductionStatus as string);
      if (TAstatus) {
        query = query.where('DailyTrack.TAStatus', TAstatus as string);
      }

      if (IsCompleted) {
        query = query.where('DailyTrack.IsCompleted', Number(IsCompleted));
      }

      // Push base filters on DailyTrack columns directly
      if (sapdCodes.length > 0) query.whereIn('DailyTrack.SAPDCode', sapdCodes);

      if (costCentreCode) {
        query = query.where('DailyTrack.CostCentreCode', String(costCentreCode));
      }
      if (staffTypeList.length > 0) {
        query = query.whereIn('DailyTrack.StaffType', staffTypeList);
      } else {
        query = query.whereIn('DailyTrack.StaffType', dpStaffTypeKeyArray);
      }
      if (filteredEmployeeIdList.length > 0) {
        query = query.whereIn('DailyTrack.EmployeeId', filteredEmployeeIdList);
      }

      if (StartDate && EndDate) {
        query = query.whereBetween('DailyTrack.Date', [StartDate as string, EndDate as string]);
      }
      else if (PayrollStartDate && PayrollEndDate) {
        query = query.whereBetween('DailyTrack.Date', [PayrollStartDate as string, PayrollEndDate as string]);
      }

      // else {
      //   // Enforce a default rolling 30-day window to avoid scanning the entire table
      //   const end = moment().format('YYYY-MM-DD');
      //   const start = moment().subtract(30, 'days').format('YYYY-MM-DD');
      //   query = query.whereBetween('DailyTrack.Date', [start, end]);
      // }

      if (excludeGradeNames) {
        query = query.whereNotIn('DailyTrack.Grade', excludeGradeNames)
      }

      if (excludeGroupNames) {
        query = query.whereNotIn('DailyTrack.Group', excludeGroupNames)
      }

      // Exclude employees and day statuses using set-based filters
      if (excludeIds.length > 0) {
        query = query.whereNotIn('DailyTrack.EmployeeId', excludeIds);
      }

      if (payrollPeriodId) {
        query = query.where('DailyTrack.DeductedPayrollPeriodId', Number(payrollPeriodId));
      }

      query = query.where(build => {
        build.whereIn('DailyTrack.DayStatusId', allowedDayStatusIds)
          .orWhereIn('DailyTrack.TrackDayStatusId', allowedDayStatusIds)
      })
      // // Combined day status filtering in one query
      // query = query.where(function() {
      //   this.whereIn('DailyTrack.DayStatusId', allowedDayStatusIds)
      //       .orWhereIn('DailyTrack.DailyTrackId', [...leaveTrackIdsList, ...travelTrackIdsList]);
      // });
      // Order by indexed columns for stable results
      query = query.orderBy(['DailyTrack.Date', 'DailyTrack.EmployeeId']);

      // Get total count of items (before pagination)
      const total = await query.clone().resultSize();
      const records = await query.offset(offset).limit(perPage);
      // console.log('records',records);
      // Early return for empty page
      if (!records.length) {
        res.status(StatusCodes.OK).json(
          successResponse(
            SUCCESS_MESSAGES.DEDUCTION.RETRIEVED,
            [],
            StatusCodes.OK,

          ));
        return;
      }

      const staffTypesInfo: any = dpStaffTypes;
      // OPTIMIZATION 6: Batch employee data enrichment (no more N+1 queries)
      const enrichedData = records.map((row: any) => ({
        DailyTrackId: row.DailyTrackId,
        EmployeeId: row.EmployeeId,
        Name: row.Name,
        CostCentreCode: row.CostCentreCode || '',
        Department: row.CostCentreCode + ' - ' + row.CostCentreName || '', // Use CostCentreCode directly instead of expensive join
        Division: row.Division || '',
        Group: row.Group || '',
        EType: row.eType || '',
        StaffType: row.StaffType || '',
        StaffTypeName: row.StaffType ? staffTypesInfo[row.StaffType] : '',
        Grade: row.Grade || '',
        Date: row.Date || '',
        Day: row.Day || '',
        DayStatusId: row.DayStatusId || '',
        Reason: (row.Reason || '').trim(),
        TrackStatus: row.TrackStatus || '',
        TAstatus: row.TAStatus || '',
        IsCompleted: row.IsCompleted || 0,
        DeductionStatus: row.DeductionStatus || 'Pending',
        Shift: (row.Shift || '').trim(),
        DeductionSalaryMonth: row.DeductionDate ? moment(row.DeductionDate).format('MMMM') : '',
        DeductionYear: row.DeductionDate ? moment(row.DeductionDate).year() : 0,
        DeductionDate: row.DeductionDate || '',
        CreatedBy: row.CreatedBy,
        ModifiedBy: row.ModifiedBy,
        CreatedDate: row.CreatedDate || '',
        ModifiedDate: row.ModifiedDate || '',
        SubmissionId: row.SubmissionId || '',
        LeaveTrack: row.LeaveTrack || '',
        TravelTrack: row.TravelTrack || '',
        DeductedPayrollPeriod: row.DeductedPayrollPeriod || {},
        PaybackPayrollPeriod: row.PaybackPayrollPeriod || {},
        PaybackPayrollPeriodId: row.PaybackPayrollPeriodId || 0,
        DeductedPayrollPeriodId: row.DeductedPayrollPeriodId || 0,
        TrackDayStatusId: row.TrackDayStatusId || 0,
        ReferenceNumber: row.ReferenceNo || '',
        IncompleteStatusId: row.IncompleteStatusId || 0,
        IncompleteStatusReason: (row.IncompleteStatusId) ? row.IncompleteStatus.Reason : '',
      }));

      res.status(StatusCodes.OK).json(getResponse(
        SUCCESS_MESSAGES.DEDUCTION.RETRIEVED,
        enrichedData,
        StatusCodes.OK,
        pageNumber,
        perPage,
        total,
        keyword,
        sortColumn,
        sortOrder
      ));

    } catch (error) {
      console.error('Error in getUpdatededuction:', error);
      next(error);
    }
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

  static parseAndCombineDateTime(dateStr: string, timeVal: any) {
    if (!dateStr || !timeVal) return null;

    // Ensure time string is in HH:mm format
    let timeStr = timeVal.toString();
    if (/^\d{3,4}$/.test(timeStr)) {
      timeStr = timeStr.padStart(4, '0');
      timeStr = `${timeStr.slice(0, 2)}:${timeStr.slice(2, 4)}`;
    }

    // Combine date and time into full datetime string
    const datePart = moment(dateStr).format('YYYY-MM-DD');
    const dateTimeStr = `${datePart}T${timeStr}`;

    const combined = moment(dateTimeStr, moment.ISO_8601);
    return combined.isValid() ? combined : null;
  }

  static formatTime = (value: any) => {
    // console.log("time",time)
    if (typeof value === 'string' && value.includes(':')) {
      // Value is like '07:43'
      return moment(value, 'HH:mm').format('h:mm A'); // → '7:43 AM'
    }

    // Handle raw numbers like 743
    let timeStr = value.toString().padStart(4, '0');
    return `${timeStr.slice(0, 2)}:${timeStr.slice(2, 4)}`;
  };

  public async getUpdatedeductionById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params;
      const numericId = Number(id);
      if (isNaN(numericId)) {
        // if(v.isInteger(id)){  // if(v.isNumber(id)){
        res
          .status(StatusCodes.INVALID_PARAMS)
          .json(
            errorResponse(
              ERROR_MESSAGES.DEDUCTION.INVALID_ID,
              ERROR_MESSAGES.INVALID,
              StatusCodes.INVALID_PARAMS
            )
          );
        return;
      }


    } catch (error) {
      next(error);
    }
  }

  public async updateUpdatededuction(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const idsParam = req.body.Ids;

      // Validate IDs presence
      if (!idsParam) {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              ERROR_MESSAGES.DEDUCTION.REQUIRED_ID,
              ERROR_MESSAGES.REQUIRED,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      // Parse and validate IDs
      const ids = idsParam
        .split(',')
        .map((id: string) => Number(id.trim()))
        .filter((id: number) => !isNaN(id));

      if (ids.length === 0) {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              ERROR_MESSAGES.DEDUCTION.INVALID_ID,
              ERROR_MESSAGES.INVALID,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      const payrollPeriod = await getPayrollPeriod(req, res);
      const payrollPeriodId = payrollPeriod ? payrollPeriod.PayRollUpdateId : 0;


      if (!payrollPeriodId) {
        res
          .status(StatusCodes.BAD_REQUEST)
          .json(
            errorResponse(
              "Payroll Period is Required to set",
              ERROR_MESSAGES.REQUIRED,
              StatusCodes.BAD_REQUEST
            )
          );
        return;
      }

      // Get current timestamp
      const now = moment()
        .tz('Asia/Kuala_Lumpur')
        .format('YYYY-MM-DD HH:mm:ss');


      // Prepare update data for DailyTrack
      const updateData = {
        DeductionStatus: 'Deducted',
        DeductionSalaryMonth: moment().format('MM'),
        DeductionDate: now,
        ModifiedDate: now,
        PaybackStatus: 'Pending',
        DeductedPayrollPeriodId: payrollPeriodId,
        // ModifiedBy: currentUserId,
      };

      const updatedDeductions = [];

      for (const id of ids) {
        const updated = await DailyTrack.query()
          .context({ user: res, patch: true })
          .patchAndFetchById(id, updateData);

        if (updated) {
          updatedDeductions.push(updated);
        }
      }

      if (updatedDeductions.length === 0) {
        res
          .status(StatusCodes.NOT_FOUND)
          .json(
            errorResponse(
              ERROR_MESSAGES.DEDUCTION.NOT_FOUND,
              ERROR_MESSAGES.NOT_FOUND,
              StatusCodes.NOT_FOUND
            )
          );
        return;
      }

      res
        .status(StatusCodes.OK)
        .json(
          successResponse(
            SUCCESS_MESSAGES.DEDUCTION.UPDATED,
            updatedDeductions,
            StatusCodes.OK
          )
        );
      return;
    } catch (error) {
      next(error);
    }
  }

  static formatDate = (dateStr: string): string => {
    const [day, month, year] = dateStr
      .split('/')
      .map(num => num.padStart(2, '0'));
    return `${day}${month}${year}`;
  };
}

export default new UpdatedeductionController();
